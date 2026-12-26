// functions/api/langgraph.js — مدرّب المادة: سياق الطالب + آخر الرسائل + مصادر الملفات.
// الاسم محفوظ لأن الواجهة تستدعيه، لكن التنسيق الفعلي طلب واحد:
//   - stream:true → بثّ SSE ({type:'meta'}, {type:'delta'}, {type:'done'})
//   - بلا stream   → رد JSON كامل (للتوافق والاختبارات)
import {
  bearerToken,
  completeText,
  envValue,
  json,
  methodNotAllowed,
  parseKeys,
  readJson,
  retrieveChunks,
  streamCompletion,
} from '../../server/ai.js';
import { verifyAccessToken } from '../../server/auth.js';
import { preflight, withCors } from '../../server/cors.js';
import { enforceDailyAiBudget, enforceRateLimit } from '../../server/rateLimit.js';

const GROQ_MODEL_NOTE = 'openai/gpt-oss-20b';
const HISTORY_LIMIT = 10;
const HISTORY_CONTENT_LIMIT = 2000;
const CONTEXT_LIST_LIMIT = 8;

const DEPTH = {
  simple: {
    maxTokens: 220,
    instruction:
      'قواعد الإجابة البسيطة: أجب بإجابة قصيرة جداً ومباشرة، جملة واحدة أو جملتين أو ثلاث على الأكثر. لا تشرح أكثر من اللازم.',
  },
  medium: {
    maxTokens: 700,
    instruction:
      'قواعد الإجابة المتوسطة: أجب بإجابة متوسطة الطول (حوالي فقرة إلى فقرتين)، مع شرح واضح ومفيد وأمثلة موجزة عند الحاجة.',
  },
  deep: {
    maxTokens: 2000,
    instruction:
      'قواعد الإجابة العميقة: أجب بشرح كامل وشامل ودقيق علمياً، مع الأساسيات والتفاصيل والتطبيق العملي والأمثلة. رتب الإجابة في نقاط وفقرات واضحة.',
  },
};

const FORMAT_RULE =
  '\n\nقواعد التنسيق المهمة: نظّم إجابتك بفقرات منفصلة. ضع سطراً فارغاً قبل كل فكرة أو نقطة جديدة. لا تكتب كل النص في سطر واحد. استخدم نقاطاً قصيرة عند تعداد الأفكار. لا تستخدم أي رموز markdown مثل ** أو ## أو * .';

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
  'X-Content-Type-Options': 'nosniff',
};

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/** آخر رسائل المحادثة فقط، بدورين مسموحين، وبلا رسائل فارغة. */
export function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const cleaned = [];
  for (const item of raw) {
    const role = item?.role === 'assistant' ? 'assistant' : item?.role === 'user' ? 'user' : null;
    const content = typeof item?.content === 'string' ? item.content.trim().slice(0, HISTORY_CONTENT_LIMIT) : '';
    if (!role || !content) continue;
    cleaned.push({ role, content });
  }
  return cleaned.slice(-HISTORY_LIMIT);
}

/** سياق الطالب المختصر: الكلية والسنة والمواد فقط (بلا اسم أو بريد). */
export function sanitizeContext(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const faculty = cleanText(raw.faculty, 80);
  const year = cleanText(String(raw.year ?? ''), 20);
  const subjects = Array.isArray(raw.subjects)
    ? raw.subjects.map((item) => cleanText(item, 60)).filter(Boolean).slice(0, CONTEXT_LIST_LIMIT)
    : [];
  if (!faculty && !year && !subjects.length) return null;
  return { faculty, year, subjects };
}

export function buildContextPrompt(context) {
  if (!context) return '';
  const lines = [];
  if (context.faculty) lines.push(`الكلية/التخصص: ${context.faculty}`);
  if (context.year) lines.push(`السنة الدراسية: ${context.year}`);
  if (context.subjects.length) lines.push(`المواد الحالية: ${context.subjects.join('، ')}`);
  if (!lines.length) return '';
  return `\n\nسياق الطالب (استخدمه لتخصيص الأمثلة والمصطلحات بما يناسب مرحلته، ولا تفترض معلومات لم يذكرها):\n- ${lines.join('\n- ')}`;
}

/** يحوّل مقتطفات RAG إلى بيانات مصادر آمنة للعرض (بلا محتوى الملف كاملاً). */
export function formatSources(chunks) {
  if (!Array.isArray(chunks)) return [];
  const sources = [];
  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index];
    if (!chunk) continue;
    const metadata = chunk.metadata && typeof chunk.metadata === 'object' ? chunk.metadata : {};
    const title = cleanText(
      chunk.file_title
        || chunk.file_name
        || chunk.title
        || metadata.file_title
        || metadata.file_name
        || metadata.title
        || chunk.source,
      120,
    ) || 'ملف مرفوع';
    let similarity = null;
    if (typeof chunk.similarity === 'number' && Number.isFinite(chunk.similarity)) {
      const normalized = chunk.similarity > 1 ? chunk.similarity / 100 : chunk.similarity;
      similarity = Math.max(0, Math.min(1, normalized));
    }
    const chunkIndex = Number.isInteger(chunk.chunk_index)
      ? chunk.chunk_index
      : (Number.isInteger(metadata.chunk_index) ? metadata.chunk_index : index);
    sources.push({ title, similarity, chunkIndex });
  }
  return sources;
}

function buildCoachPrompt({ chunks, sources, context }) {
  const contextNote = buildContextPrompt(context);
  if (!chunks.length) {
    return `أنت مساعد طبي ذكي وشامل. أجب على سؤال الطالب بأسلوب أكاديمي دقيق وواضح.${contextNote}`;
  }
  const excerpts = chunks
    .map((chunk, index) => {
      const content = typeof chunk?.content === 'string' ? chunk.content.trim() : '';
      if (!content) return '';
      const title = sources[index]?.title || 'ملف مرفوع';
      return `[${index + 1}] (${title}): ${content}`;
    })
    .filter(Boolean)
    .join('\n\n');
  return `أنت مساعد طبي ذكي. أجب بناءً على ملفات الطالب أولاً، ثم أكمل من معرفتك الطبية إن لزم. إذا استخدمت نصاً من ملف فاذكر اسمه بين قوسين.\n\nالنصوص:\n${excerpts}${contextNote}`;
}

/**
 * يحوّل بثّ المزوّد (OpenAI SSE) إلى عقد المدرّب المبسّط:
 * meta أولاً (المصادر والوضع)، ثم delta لكل شظية نص، ثم done أو error.
 */
export function coachEventStream(upstreamBody, meta) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const send = (controller, payload) => {
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
  };

  return new ReadableStream({
    async start(controller) {
      send(controller, { type: 'meta', ...meta });
      const reader = upstreamBody.getReader();
      let buffer = '';
      let sawDelta = false;
      const handleBlock = (block) => {
        const dataLines = block
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim());
        if (!dataLines.length) return;
        const data = dataLines.join('\n');
        if (!data || data === '[DONE]') return;
        try {
          const parsed = JSON.parse(data);
          const choice = parsed?.choices?.[0];
          const delta = choice?.delta?.content ?? choice?.message?.content;
          if (typeof delta === 'string' && delta) {
            sawDelta = true;
            send(controller, { type: 'delta', text: delta });
          }
        } catch {
          // قطعة غير مكتملة من المزوّد؛ نتجاهلها حتى يكتمل السطر.
        }
      };
      const drain = () => {
        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          handleBlock(buffer.slice(0, boundary));
          buffer = buffer.slice(boundary + 2);
          boundary = buffer.indexOf('\n\n');
        }
      };
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          drain();
        }
        buffer += decoder.decode().replace(/\r\n/g, '\n');
        if (buffer.trim()) handleBlock(buffer);
        if (sawDelta) send(controller, { type: 'done' });
        else send(controller, { type: 'error', message: 'لم يصل رد من المدرّب. أعد المحاولة.' });
      } catch {
        send(controller, { type: 'error', message: 'انقطع الاتصال أثناء توليد الإجابة.' });
      } finally {
        try { reader.releaseLock(); } catch { /* القارئ أُغلق */ }
        controller.close();
      }
    },
    cancel() {
      try { upstreamBody.cancel?.(); } catch { /* تجاهل */ }
    },
  });
}

async function handlePost({ request, env }) {
  const body = await readJson(request);
  if (!body || typeof body !== 'object') {
    return json({ error: 'الرسالة فارغة' }, 400);
  }

  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) return json({ error: 'الرسالة فارغة' }, 400);

  const token = bearerToken(request);
  const auth = await verifyAccessToken({ env, token });
  if (!auth.ok) return json({ error: auth.error }, auth.status);
  const userId = auth.user.id;

  // حدّ التكلفة قبل أي استرجاع أو توليد: السقف اليومي المشترك أولاً ثم حدّ المستخدم.
  const daily = await enforceDailyAiBudget({ env });
  if (daily) return daily;
  const limited = await enforceRateLimit({
    request, env, userId, preset: 'coach',
  });
  if (limited) return limited;

  const depth = Object.prototype.hasOwnProperty.call(DEPTH, body.depth) ? body.depth : 'simple';
  const config = DEPTH[depth];
  const history = sanitizeHistory(body.history);
  const context = sanitizeContext(body.context);

  const { chunks, error: retrievalError } = await retrieveChunks({
    env,
    query,
    userId,
    accessToken: token,
    limit: 5,
    threshold: 0,
  });
  const sources = formatSources(chunks);
  const mode = chunks.length ? 'files' : 'general';
  const basePrompt = buildCoachPrompt({ chunks, sources, context });
  const systemPrompt = `${basePrompt}\n\n${config.instruction}${FORMAT_RULE}`;
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: query },
  ];
  const meta = { mode, grounded: chunks.length > 0, sources, depth };

  if (body.stream === true) {
    const hasGroq = parseKeys(envValue(env, 'GROQ_API_KEYS')).length > 0;
    const hasOpenRouter = Boolean(envValue(env, 'OPENROUTER_KEY'));
    if (!hasGroq && !hasOpenRouter) {
      return json({ error: 'خدمة الذكاء الاصطناعي غير مهيأة على الخادم.' }, 500);
    }

    try {
      const upstream = await streamCompletion({
        env,
        request,
        messages,
        maxTokens: config.maxTokens,
        temperature: 0.4,
      });
      if (!upstream.ok || !upstream.body) {
        return json({ error: 'تعذّر توليد الرد من المزوّد حالياً.' }, 502);
      }
      const headers = { ...SSE_HEADERS };
      const provider = upstream.headers.get('X-Provider');
      const model = upstream.headers.get('X-Model');
      if (provider) headers['X-Provider'] = provider;
      if (model) headers['X-Model'] = model;
      return new Response(coachEventStream(upstream.body, meta), { status: 200, headers });
    } catch {
      return json({ error: 'تعذّر توليد الرد من المزوّد حالياً.' }, 502);
    }
  }

  try {
    const { text, model } = await completeText({
      env,
      request,
      messages,
      maxTokens: config.maxTokens,
      temperature: 0.4,
    });

    return json({
      success: true,
      finalAnswer: text,
      mode,
      sources,
      debugInfo: {
        chunksFound: chunks.length,
        model,
        preferredModel: GROQ_MODEL_NOTE,
        depth,
        historyCount: history.length,
        hasContext: Boolean(context),
      },
    });
  } catch {
    return json({ error: 'تعذّر توليد الرد من المزوّد حالياً.' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context || {};
  return withCors(await handlePost({ request, env }), request, env);
}

export function onRequestOptions({ request, env } = {}) {
  return preflight(request, env);
}

export function onRequest() {
  return methodNotAllowed('POST');
}
