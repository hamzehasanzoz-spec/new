// schema.js — مخطط السؤال الموحّد والتحقق منه (قابل للاستخدام في المتصفح وسكربتات Node).
// لا يعتمد على React أو المتصفح حتى يمكن استيراده من scripts/*.mjs أيضاً.

export const CONTENT_FACULTIES = ['medicine', 'dentistry', 'pharmacy'];
export const CONTENT_TYPES = ['mcq', 'tf'];
export const MIN_OPTIONS = 3;
export const MAX_OPTIONS = 5;
export const MIN_PER_TOPIC = 8;
export const MIN_PER_SUBJECT = 20;

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{2,}$/;

function cleanText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function parseAnswer(value, options, type) {
  if (type === 'tf') {
    if (typeof value === 'boolean') return value ? 0 : 1;
    const text = cleanText(value).toLowerCase();
    if (['0', 'صح', 'true', 'صحيح', 't'].includes(text)) return 0;
    if (['1', 'خطأ', 'false', 'خاطئ', 'f'].includes(text)) return 1;
    if (typeof value === 'number' && (value === 0 || value === 1)) return value;
    return null;
  }
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  const text = cleanText(value);
  if (!text) return null;
  if (/^[A-Ea-e]$/.test(text)) return text.toUpperCase().charCodeAt(0) - 65;
  if (/^-?\d+$/.test(text)) return Number(text);
  if (options.length) {
    const idx = options.findIndex((o) => o === text);
    if (idx >= 0) return idx;
  }
  return null;
}

/**
 * ينظّف سؤالاً خاماً ويعيد الشكل الموحّد (بلا حكم على صحته).
 * يعيد null إذا لم يكن كائناً.
 */
export function normalizeQuestion(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = cleanText(raw.type) || 'mcq';
  const options = (Array.isArray(raw.options) ? raw.options : []).map(cleanText);
  while (options.length && !options[options.length - 1]) options.pop();
  if (type === 'tf' && options.length === 0) options.push('صح', 'خطأ');

  const answer = parseAnswer(raw.answer, options, type);
  const year = raw.year === '' || raw.year == null ? null : Number(raw.year);
  const difficulty = raw.difficulty === '' || raw.difficulty == null ? null : Number(raw.difficulty);

  return {
    id: cleanText(raw.id),
    faculty: cleanText(raw.faculty),
    year: Number.isInteger(year) ? year : null,
    subjectId: cleanText(raw.subjectId),
    topic: cleanText(raw.topic),
    type,
    difficulty: Number.isInteger(difficulty) ? difficulty : null,
    prompt: cleanText(raw.prompt),
    options,
    answer: answer == null ? NaN : answer,
    explanation: cleanText(raw.explanation),
    source: cleanText(raw.source),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map(cleanText).filter(Boolean)
      : cleanText(raw.tags).split(/[|,;]/).map(cleanText).filter(Boolean),
    media: raw.media || null,
    version: Number.isInteger(Number(raw.version)) && Number(raw.version) > 0 ? Number(raw.version) : 1,
  };
}

/** يتحقق من سؤال واحد. */
export function validateQuestion(raw) {
  const q = normalizeQuestion(raw);
  const errors = [];
  const warnings = [];

  if (!q) return { ok: false, errors: ['السؤال ليس كائناً صالحاً'], warnings, question: null };

  if (!q.id) errors.push('id مطلوب');
  else if (!ID_RE.test(q.id)) errors.push('id يجب أن يكون ASCII ثابتاً (حروف/أرقام/. _ : -) بطول 3+');
  if (!q.subjectId) errors.push('subjectId مطلوب');
  if (!q.topic) errors.push('topic مطلوب (كل جلسة موضوع واحد)');
  if (q.faculty && !CONTENT_FACULTIES.includes(q.faculty)) {
    errors.push(`faculty غير معروف: ${q.faculty}`);
  }
  if (q.year != null && (!Number.isInteger(q.year) || q.year < 1 || q.year > 6)) {
    errors.push('year يجب أن يكون بين 1 و6');
  }
  if (q.difficulty != null && (q.difficulty < 1 || q.difficulty > 5)) {
    errors.push('difficulty يجب أن يكون بين 1 و5');
  }
  if (q.prompt.length < 8) errors.push('نص السؤال قصير جداً (8 أحرف على الأقل)');
  if (q.explanation.length < 10) errors.push('الشرح إلزامي (10 أحرف على الأقل)');

  if (!CONTENT_TYPES.includes(q.type)) errors.push(`type غير مدعوم: ${q.type}`);

  if (q.type === 'tf') {
    if (q.options.length !== 2) errors.push('سؤال صح/خطأ يحتاج خيارين فقط');
    else if (q.options[0] !== 'صح' || q.options[1] !== 'خطأ') {
      errors.push('خيارات صح/خطأ يجب أن تكون ["صح", "خطأ"] بهذا الترتيب');
    }
    if (q.answer !== 0 && q.answer !== 1) errors.push('إجابة صح/خطأ يجب أن تكون 0 (صح) أو 1 (خطأ)');
  } else {
    if (q.options.length < MIN_OPTIONS || q.options.length > MAX_OPTIONS) {
      errors.push(`عدد الخيارات يجب أن يكون ${MIN_OPTIONS}–${MAX_OPTIONS}`);
    }
    if (q.options.some((opt) => !opt)) errors.push('يوجد خيار فارغ بين الخيارات');
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
      errors.push('answer يجب أن يكون فهرساً صالحاً داخل الخيارات');
    }
    if (new Set(q.options).size !== q.options.length) errors.push('توجد خيارات مكررة');
  }

  if (!q.source) warnings.push('source مفقود (يُفضّل ذكر المرجع)');
  if (!q.tags.length) warnings.push('tags فارغة (تساعد البحث والتصفية)');

  return { ok: errors.length === 0, errors, warnings, question: q };
}

/**
 * يتحقق من ملف مادة كامل: أسئلة + إحصاءات الموضوعات + التكرار.
 * @returns {{ok:boolean,errors:string[],warnings:string[],questions:object[],stats:object}}
 */
export function validateSubjectContent(
  { subjectId, questions } = {},
  { minPerTopic = MIN_PER_TOPIC, minPerSubject = MIN_PER_SUBJECT } = {},
) {
  const errors = [];
  const warnings = [];
  const clean = [];
  const ids = new Set();
  const topics = new Map();

  if (!subjectId) errors.push('subjectId مطلوب لملف المادة');
  if (!Array.isArray(questions)) {
    return { ok: false, errors: [...errors, 'questions يجب أن تكون مصفوفة'], warnings, questions: [], stats: {} };
  }

  questions.forEach((raw, index) => {
    const result = validateQuestion(raw);
    if (!result.ok) {
      errors.push(`السؤال #${index + 1}${raw?.id ? ` (${raw.id})` : ''}: ${result.errors.join(' · ')}`);
      return;
    }
    const q = result.question;
    if (subjectId && q.subjectId !== subjectId) {
      errors.push(`السؤال ${q.id}: subjectId (${q.subjectId}) لا يطابق ملف المادة (${subjectId})`);
      return;
    }
    if (ids.has(q.id)) {
      errors.push(`id مكرر: ${q.id}`);
      return;
    }
    ids.add(q.id);
    clean.push(q);
    topics.set(q.topic, (topics.get(q.topic) || 0) + 1);
    result.warnings.forEach((w) => warnings.push(`${q.id}: ${w}`));
  });

  const byTopic = Object.fromEntries(topics);
  const topicCount = topics.size;
  const total = clean.length;

  if (topicCount === 0) warnings.push('لا يوجد أي موضوع في الملف');
  Object.entries(byTopic).forEach(([topic, count]) => {
    if (count < minPerTopic) {
      warnings.push(`الموضوع «${topic}» فيه ${count} سؤالاً فقط (الحد المفضّل ${minPerTopic} لبناء جلسة كاملة)`);
    }
  });
  if (total < minPerSubject) {
    warnings.push(`المادة فيها ${total} سؤالاً فقط (الحد المفضّل ${minPerSubject} لفتح تحدي المادة)`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    questions: clean,
    stats: { total, topicCount, topics: byTopic },
  };
}
