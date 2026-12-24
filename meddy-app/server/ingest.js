// server/ingest.js — تفكيك نص الملف إلى مقتطفات وفهرستها الدلالية عبر Jina ثم حفظها في Supabase.
//
// التصميم:
//  - استخراج النص من PDF يحدث في المتصفح (src/lib/fileExtractor.js) ثم يُرسل النص هنا.
//  - الخادم يتحقق من الجلسة أولاً، ثم يحدّ الطول والعدد والتكلفة قبل أي اتصال مدفوع.
//  - الحفظ يجري بتوكن المستخدم نفسه (RLS): لا حاجة إلى service role، ولا يمكن الكتابة لغيره.
//  - بلا Node APIs (Buffer/process) كي يعمل كما هو على Workers وNode.
import { envValue } from './ai.js';
import { supabaseAuthConfig } from './auth.js';

export const MAX_INGEST_CHARS = 80000;
export const MAX_INGEST_BODY_BYTES = 600000;
export const CHUNK_SIZE = 1200;
export const CHUNK_OVERLAP = 150;
export const MAX_INGEST_CHUNKS = 120;
export const EMBED_BATCH_SIZE = 32;
export const EMBED_DIMENSIONS = 1024;

const JINA_EMBEDDINGS_URL = 'https://api.jina.ai/v1/embeddings';
const EMBED_TIMEOUT_MS = 25000;

function normalizeSpaces(value, max) {
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().slice(0, max)
    : '';
}

/**
 * تفكيك نص طويل إلى مقتطفات متراكبة (chunks) مع تفضيل حدود الفقرات والأسطر
 * والجمل والمسافات. دالة نقية قابلة للاختبار ولا تتصل بأي خدمة.
 */
export function chunkText(raw, {
  maxChars = CHUNK_SIZE,
  overlap = CHUNK_OVERLAP,
  maxChunks = MAX_INGEST_CHUNKS,
} = {}) {
  if (typeof raw !== 'string') return [];
  const parsedSize = Math.floor(Number(maxChars));
  const size = Number.isFinite(parsedSize) && parsedSize >= 50 ? parsedSize : CHUNK_SIZE;
  const parsedOverlap = Math.floor(Number(overlap));
  const lap = Number.isFinite(parsedOverlap)
    ? Math.max(0, Math.min(parsedOverlap, size - 1))
    : CHUNK_OVERLAP;
  const parsedCap = Math.floor(Number(maxChunks));
  const cap = Number.isFinite(parsedCap) && parsedCap >= 1 ? parsedCap : MAX_INGEST_CHUNKS;

  const text = raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!text) return [];

  const boundaries = [
    ['\n\n', 2],
    ['\n', 1],
    ['. ', 1],
    ['؟ ', 1],
    ['! ', 1],
    [' ', 0],
  ];
  const chunks = [];
  let start = 0;

  while (start < text.length && chunks.length < cap) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const minBreak = start + Math.floor(size * 0.6);
      for (const [separator, keep] of boundaries) {
        const index = text.lastIndexOf(separator, end - separator.length);
        if (index >= minBreak) {
          end = index + keep;
          break;
        }
      }
    }
    const piece = text.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= text.length) break;
    start = Math.max(start + 1, end - lap);
  }

  return chunks;
}

/** التحقق من حقول طلب الفهرسة وتوحيدها. يعيد { ok, value } أو { ok:false, status, error }. */
export function normalizeIngestPayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, status: 400, error: 'الطلب غير صالح.' };
  }
  const filename = normalizeSpaces(raw.filename, 200);
  if (!filename) {
    return { ok: false, status: 400, error: 'اسم الملف مطلوب.' };
  }
  if (typeof raw.text !== 'string') {
    return { ok: false, status: 400, error: 'نص الملف مطلوب.' };
  }
  const text = raw.text.trim();
  if (!text) {
    return {
      ok: false,
      status: 400,
      error: 'نص الملف فارغ. تأكد أن الملف يحتوي نصاً قابلاً للاستخراج.',
    };
  }
  if (text.length > MAX_INGEST_CHARS) {
    return {
      ok: false,
      status: 413,
      error: `نص الملف أطول من الحد المسموح (${MAX_INGEST_CHARS} حرف). قسّم الملف أو ارفع فصلاً أصغر.`,
    };
  }

  const title = normalizeSpaces(raw.title, 200) || filename;
  const mimeType = normalizeSpaces(raw.mimeType, 100);
  let sizeBytes = 0;
  if (Number.isFinite(raw.sizeBytes) && raw.sizeBytes > 0) {
    sizeBytes = Math.min(Math.floor(raw.sizeBytes), 100 * 1024 * 1024);
  }

  return { ok: true, value: { filename, title, mimeType, sizeBytes, text } };
}

/** قراءة جسم JSON بحدّ أقصى للبايتات (يمنع رفع أجسام ضخمة إلى الذاكرة). */
export async function readLimitedJson(request, maxBytes = MAX_INGEST_BODY_BYTES) {
  const lengthHeader = Number(request?.headers?.get('content-length'));
  if (Number.isFinite(lengthHeader) && lengthHeader > maxBytes) {
    return { ok: false, status: 413, error: 'حجم الطلب أكبر من الحد المسموح.' };
  }
  if (!request?.body) {
    return { ok: false, status: 400, error: 'الطلب غير صالح.' };
  }

  const reader = request.body.getReader();
  const parts = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch { /* القارئ أُغلق */ }
        return { ok: false, status: 413, error: 'حجم الطلب أكبر من الحد المسموح.' };
      }
      parts.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: 'تعذّر قراءة الطلب.' };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }

  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, status: 400, error: 'الطلب غير صالح.' };
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'الطلب غير صالح.' };
  }
  return { ok: true, body };
}

function validVector(vector) {
  if (!Array.isArray(vector) || vector.length !== EMBED_DIMENSIONS) return false;
  for (const value of vector) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  }
  return true;
}

/**
 * توليد التمثيلات الدلالية لمقتطفات الملف على دفعات عبر Jina.
 * يعيد { ok:true, embeddings } أو { ok:false, status, error } بلا رمي.
 */
export async function embedChunks({ env, chunks, fetchImpl = fetch }) {
  const jinaKey = envValue(env, 'JINA_API_KEY', 'VITE_JINA_API_KEY');
  if (!jinaKey) {
    return { ok: false, status: 500, error: 'مفتاح الفهرسة JINA_API_KEY غير مضبوط على الخادم.' };
  }
  if (!Array.isArray(chunks) || !chunks.length) {
    return { ok: false, status: 400, error: 'لا توجد مقتطفات لفهرستها.' };
  }

  const embeddings = [];
  for (let offset = 0; offset < chunks.length; offset += EMBED_BATCH_SIZE) {
    const batch = chunks.slice(offset, offset + EMBED_BATCH_SIZE);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), EMBED_TIMEOUT_MS);
    let response;
    try {
      response = await fetchImpl(JINA_EMBEDDINGS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jinaKey}`,
        },
        body: JSON.stringify({
          model: 'jina-embeddings-v3',
          task: 'retrieval.passage',
          dimensions: EMBED_DIMENSIONS,
          input: batch,
        }),
        signal: controller.signal,
      });
    } catch {
      return { ok: false, status: 502, error: 'تعذّر الاتصال بخدمة الفهرسة.' };
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        error: `فشل توليد التمثيلات الدلالية (HTTP ${response.status}).`,
      };
    }
    const data = await response.json().catch(() => null);
    const rows = Array.isArray(data?.data) ? data.data : null;
    if (!rows || rows.length !== batch.length) {
      return { ok: false, status: 502, error: 'رد خدمة الفهرسة غير مكتمل.' };
    }
    const ordered = [...rows].sort((a, b) => (a?.index ?? 0) - (b?.index ?? 0));
    for (const row of ordered) {
      if (!validVector(row?.embedding)) {
        return { ok: false, status: 502, error: 'رد التمثيلات الدلالية غير صالح.' };
      }
      embeddings.push(row.embedding);
    }
  }

  return { ok: true, embeddings };
}

async function rollbackDocument({ restUrl, headers, documentId, fetchImpl }) {
  try {
    await fetchImpl(
      `${restUrl}/documents?id=eq.${encodeURIComponent(documentId)}`,
      { method: 'DELETE', headers },
    );
  } catch {
    // تجاهل فشل التراجع؛ الملف يبقى بحالة pending بلا مقتطفات ويمكن حذفه لاحقاً.
  }
}

/**
 * خط الفهرسة الكامل: تفكيك → تمثيلات دلالية → حفظ المستند والمقتطفات في Supabase.
 * يستخدم توكن المستخدم (RLS) بدل service role.
 */
export async function ingestDocument({
  env, userId, accessToken, payload, fetchImpl = fetch,
}) {
  const config = supabaseAuthConfig(env);
  if (!config) {
    return { ok: false, status: 503, error: 'إعداد Supabase غير مكتمل على الخادم.' };
  }

  const chunks = chunkText(payload.text);
  if (!chunks.length) {
    return { ok: false, status: 400, error: 'نص الملف فارغ.' };
  }
  if (chunks.length > MAX_INGEST_CHUNKS) {
    return { ok: false, status: 413, error: 'الملف ينتج مقتطفات أكثر من الحد المسموح.' };
  }

  const embedded = await embedChunks({ env, chunks, fetchImpl });
  if (!embedded.ok) return embedded;

  const restUrl = `${config.url}/rest/v1`;
  const headers = {
    apikey: config.key,
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  let documentId = '';
  try {
    const docResponse = await fetchImpl(`${restUrl}/documents?select=id`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify([{
        user_id: userId,
        title: payload.title,
        filename: payload.filename,
        mime_type: payload.mimeType || null,
        size_bytes: payload.sizeBytes,
        status: 'pending',
        chunk_count: chunks.length,
      }]),
    });
    if (!docResponse.ok) {
      return { ok: false, status: 502, error: 'تعذّر حفظ بيانات الملف.' };
    }
    const docData = await docResponse.json().catch(() => null);
    documentId = Array.isArray(docData) ? docData[0]?.id : docData?.id;
    if (typeof documentId !== 'string' || !documentId) {
      return { ok: false, status: 502, error: 'تعذّر حفظ بيانات الملف.' };
    }
  } catch {
    return { ok: false, status: 502, error: 'تعذّر الاتصال بقاعدة البيانات.' };
  }

  const rows = chunks.map((content, index) => ({
    document_id: documentId,
    chunk_index: index,
    content,
    metadata: {
      filename: payload.filename,
      title: payload.title,
      chunk_index: index,
      chunks_total: chunks.length,
    },
    embedding: embedded.embeddings[index],
  }));

  try {
    const chunksResponse = await fetchImpl(`${restUrl}/document_chunks`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify(rows),
    });
    if (!chunksResponse.ok) {
      await rollbackDocument({ restUrl, headers, documentId, fetchImpl });
      return { ok: false, status: 502, error: 'تعذّر حفظ مقتطفات الملف.' };
    }
  } catch {
    await rollbackDocument({ restUrl, headers, documentId, fetchImpl });
    return { ok: false, status: 502, error: 'تعذّر الاتصال بقاعدة البيانات.' };
  }

  return { ok: true, documentId, chunks: chunks.length };
}
