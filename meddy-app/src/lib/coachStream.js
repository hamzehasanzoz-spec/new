// coachStream.js — أدوات المدرّب الخفيفة: سياق الطالب، آخر الرسائل، وقراءة بثّ SSE.
// منفصلة عن hook كي تُختبر بلا React وتُستعاد في أي شاشة تحتاج المدرّب.

export const COACH_HISTORY_LIMIT = 10;

/** سياق مختصر للطالب: الكلية والسنة والمواد فقط (بلا اسم أو بريد). */
export function buildStudentContext(profile) {
  if (!profile || typeof profile !== 'object') return null;
  const faculty = typeof profile.faculty_name === 'string' ? profile.faculty_name.trim().slice(0, 80) : '';
  const year = profile.year != null ? String(profile.year).trim().slice(0, 20) : '';
  const rawSubjects = Array.isArray(profile.target_subjects) ? profile.target_subjects : [];
  const subjects = rawSubjects
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item.name === 'string') return item.name.trim();
      return '';
    })
    .filter(Boolean)
    .slice(0, 8);
  if (!faculty && !year && !subjects.length) return null;
  return { faculty, year, subjects };
}

/** آخر رسائل المحادثة بدورين صالحين وبلا ترحيب أو فقاعات فارغة. */
export function buildConversationHistory(messages, { limit = COACH_HISTORY_LIMIT, skip = [] } = {}) {
  if (!Array.isArray(messages)) return [];
  const skipped = new Set(skip.filter((text) => typeof text === 'string' && text));
  const history = [];
  for (const msg of messages) {
    if (!msg || (msg.role !== 'user' && msg.role !== 'assistant')) continue;
    if (typeof msg.content !== 'string') continue;
    const content = msg.content.trim();
    if (!content || skipped.has(content)) continue;
    history.push({ role: msg.role, content: content.slice(0, 2000) });
  }
  return history.slice(-limit);
}

function normalizeMeta(input) {
  if (!input || typeof input !== 'object') {
    return { mode: 'general', grounded: false, sources: [] };
  }
  return {
    mode: input.mode === 'files' ? 'files' : 'general',
    grounded: Boolean(input.grounded),
    sources: Array.isArray(input.sources) ? input.sources : [],
    ...(typeof input.depth === 'string' ? { depth: input.depth } : {}),
  };
}

/**
 * يقرأ بثّ المدرّب (data: {type:'meta'|'delta'|'done'|'error'}) من Response.
 * يعيد { text, meta, completed } ويرمي خطأً عربياً عند حدث خطأ أو بثّ فارغ.
 */
export async function consumeCoachStream(response, handlers = {}) {
  const { onMeta, onDelta } = handlers;
  if (!response?.body || typeof response.body.getReader !== 'function') {
    throw new Error('تعذّر قراءة رد المدرّب');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let meta = null;
  let fullText = '';
  let streamError = '';
  let completed = false;

  const handleBlock = (block) => {
    for (const line of block.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload) continue;
      let event;
      try {
        event = JSON.parse(payload);
      } catch {
        continue;
      }
      if (event?.type === 'meta') {
        meta = normalizeMeta(event);
        onMeta?.(meta);
      } else if (event?.type === 'delta' && typeof event.text === 'string' && event.text) {
        fullText += event.text;
        onDelta?.(event.text, fullText);
      } else if (event?.type === 'done') {
        completed = true;
      } else if (event?.type === 'error') {
        streamError = typeof event.message === 'string' && event.message
          ? event.message
          : 'انقطع الاتصال أثناء توليد الإجابة.';
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      handleBlock(block);
      boundary = buffer.indexOf('\n\n');
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) handleBlock(buffer.replace(/\r\n/g, '\n'));

  if (streamError) throw new Error(streamError);
  if (!fullText.trim()) throw new Error('لم يصل رد من المدرّب. أعد المحاولة.');
  return { text: fullText, meta: meta || normalizeMeta(null), completed };
}
