// documentIngest.js — فهرسة ملفات الطالب للمدرّب: استخراج النص في المتصفح ثم إرساله للخادم.
// الخادم هو من يولّد التمثيلات الدلالية ويحفظها في Supabase بتوكن المستخدم (RLS).
import { friendlyError } from './friendlyError.js';
import { apiUrl } from './api.js';

export const MAX_INGEST_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_INGEST_TEXT_CHARS = 80000;
const REQUEST_TIMEOUT_MS = 60000;

function extensionOf(name) {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || '').trim());
  return match ? match[1].toLowerCase() : '';
}

/** يتحقق من نوع الملف وحجمه قبل قراءته أو رفعه. يعيد نص خطأ عربياً أو null. */
export function validateIngestFile(file) {
  if (!file || typeof file !== 'object') return 'اختر ملفاً أولاً.';
  const name = String(file.name || '');
  const type = String(file.type || '').toLowerCase();
  const ext = extensionOf(name);
  const isPdf = type === 'application/pdf' || ext === 'pdf';
  const isTxt = type === 'text/plain' || ext === 'txt';
  if (!isPdf && !isTxt) return 'نوع الملف غير مدعوم. اختر ملف PDF أو TXT.';
  if (typeof file.size === 'number' && file.size > MAX_INGEST_FILE_BYTES) {
    return 'حجم الملف أكبر من 10MB. اختر ملفاً أصغر.';
  }
  if (typeof file.size === 'number' && file.size <= 0) {
    return 'الملف فارغ. اختر ملفاً يحتوي نصاً.';
  }
  return null;
}

/** يستخرج النص من PDF أو TXT داخل المتصفح (تحميل كسول لمحرّك PDF). */
export async function extractDocumentText(file) {
  const problem = validateIngestFile(file);
  if (problem) throw new Error(problem);
  const { extractText } = await import('./fileExtractor.js');
  return extractText(file);
}

/** عنوان مختصر من اسم الملف بلا امتداد. */
export function documentTitleFromFilename(filename) {
  const base = String(filename || '').replace(/^.*[\\/]/, '').trim();
  const withoutExt = base.replace(/\.[^.]+$/, '').trim();
  const stem = withoutExt.replace(/^\.+$/, '').trim();
  return (stem || 'ملف').slice(0, 200);
}

function uploadError(status, serverError) {
  if (typeof serverError === 'string' && serverError.trim()) return serverError.trim();
  if (status === 401) return 'انتهت الجلسة. سجّل الدخول من جديد.';
  if (status === 413) return 'الملف أكبر من الحد المسموح للفهرسة.';
  if (status === 429) return 'بلغت حدّ الفهرسة. جرّب مجدداً بعد قليل.';
  if (status === 503) return 'خدمة الفهرسة غير متاحة الآن.';
  return 'تعذّرت فهرسة الملف. حاول مرة أخرى.';
}

/**
 * يرسل النص المستخرج إلى /api/ingest-document مع توكن الجلسة.
 * يعيد { documentId, chunks } أو يرمي خطأ برسالة عربية قابلة للعرض.
 */
export async function indexDocumentText({
  filename,
  title,
  mimeType = '',
  sizeBytes = 0,
  text,
  token,
  fetchImpl = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
}) {
  if (!token) throw new Error('سجّل الدخول أولاً لفهرسة الملفات.');
  if (!filename) throw new Error('اسم الملف مطلوب.');
  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText) {
    throw new Error('لم نعثر على نص قابل للاستخراج. إن كان PDF مصوّراً فجرّب نسخة نصية.');
  }
  if (cleanText.length > MAX_INGEST_TEXT_CHARS) {
    throw new Error(
      `نص الملف أطول من الحد (${MAX_INGEST_TEXT_CHARS.toLocaleString('en-US')} حرف). قسّمه إلى ملفات أصغر ثم أعد المحاولة.`,
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetchImpl(apiUrl('/api/ingest-document'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        filename,
        title: title || documentTitleFromFilename(filename),
        mimeType,
        sizeBytes,
        text: cleanText,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('استغرقت الفهرسة وقتاً طويلاً. حاول مرة أخرى.');
    }
    throw new Error(friendlyError(err).message);
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(uploadError(response.status, data?.error));
  }
  if (!data?.success || !data?.documentId) {
    throw new Error('رد غير متوقع من خدمة الفهرسة. حاول مرة أخرى.');
  }
  return {
    documentId: data.documentId,
    chunks: Number.isFinite(data.chunks) ? data.chunks : 0,
  };
}

/**
 * المسار الكامل من الملف إلى الفهرسة: تحقق → استخراج → إرسال.
 * onStage('extracting' | 'indexing') لإظهار تقدّم واضح للطالب.
 */
export async function ingestFile(file, { token, fetchImpl = fetch, onStage } = {}) {
  const problem = validateIngestFile(file);
  if (problem) throw new Error(problem);
  onStage?.('extracting');
  let text;
  try {
    text = await extractDocumentText(file);
  } catch (err) {
    const message = typeof err?.message === 'string' ? err.message : '';
    if (message && /[\u0600-\u06FF]/.test(message)) throw new Error(message);
    throw new Error('تعذّر استخراج النص من الملف. تأكد أن الملف سليم وغير محمي بكلمة مرور.');
  }
  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText) {
    throw new Error('لم نعثر على نص قابل للاستخراج. إن كان PDF مصوّراً فجرّب نسخة نصية.');
  }
  if (cleanText.length > MAX_INGEST_TEXT_CHARS) {
    throw new Error(
      `نص الملف أطول من الحد (${MAX_INGEST_TEXT_CHARS.toLocaleString('en-US')} حرف). قسّمه إلى ملفات أصغر ثم أعد المحاولة.`,
    );
  }
  onStage?.('indexing');
  return indexDocumentText({
    filename: file.name,
    title: documentTitleFromFilename(file.name),
    mimeType: file.type || '',
    sizeBytes: Number.isFinite(file.size) ? file.size : 0,
    text: cleanText,
    token,
    fetchImpl,
  });
}
