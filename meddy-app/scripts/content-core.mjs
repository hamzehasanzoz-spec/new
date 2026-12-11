// content-core.mjs — أدوات نقيّة لخط استيراد المحتوى (CSV/JSON)، تُستخدم من السكربتات والاختبارات.
import { normalizeQuestion } from '../src/content/schema.js';

/* ── CSV ──────────────────────────────────────────────────────────────────── */
/** محلّل CSV بسيط يدعم الاقتباس والفواصل والأسطر داخل الخلايا و BOM. */
export function parseCsv(text) {
  const src = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 1; }
        else quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ''));
}

const HEADER_ALIASES = {
  id: ['id', 'questionid', 'معرف', 'المعرف'],
  faculty: ['faculty', 'الكلية'],
  year: ['year', 'السنة'],
  subjectId: ['subjectid', 'subject', 'subjectcode', 'المادة', 'معرفالمادة'],
  topic: ['topic', 'الموضوع'],
  type: ['type', 'النوع'],
  difficulty: ['difficulty', 'الصعوبة'],
  prompt: ['prompt', 'question', 'text', 'السؤال', 'نصالسؤال'],
  explanation: ['explanation', 'explain', 'الشرح', 'التفسير'],
  answer: ['answer', 'correct', 'correctanswer', 'key', 'الإجابة', 'الإجابةالصحيحة'],
  source: ['source', 'reference', 'المصدر', 'المرجع'],
  tags: ['tags', 'الوسوم'],
  media: ['media', 'الوسائط'],
  version: ['version', 'الإصدار'],
  option1: ['option1', 'choice1', 'a', 'الخيار1'],
  option2: ['option2', 'choice2', 'b', 'الخيار2'],
  option3: ['option3', 'choice3', 'c', 'الخيار3'],
  option4: ['option4', 'choice4', 'd', 'الخيار4'],
  option5: ['option5', 'choice5', 'e', 'الخيار5'],
};

function headerKey(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '');
}

const HEADER_LOOKUP = (() => {
  const map = new Map();
  Object.entries(HEADER_ALIASES).forEach(([canonical, aliases]) => {
    aliases.forEach((alias) => map.set(headerKey(alias), canonical));
  });
  return map;
})();

/** يحوّل صفوف CSV (مع صف عناوين) إلى أسئلة خام. */
export function rowsToQuestions(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return [];
  const columns = rows[0].map((h) => HEADER_LOOKUP.get(headerKey(h)) || null);

  return rows.slice(1).map((cells) => {
    const record = {};
    const options = [];
    columns.forEach((key, index) => {
      if (!key) return;
      const value = String(cells[index] ?? '').trim();
      if (/^option[1-5]$/.test(key)) {
        if (value) options[Number(key.slice(-1)) - 1] = value;
      } else {
        record[key] = value;
      }
    });
    const compactOptions = options.filter(Boolean);
    if (compactOptions.length) record.options = compactOptions;
    return record;
  });
}

/* ── JSON ─────────────────────────────────────────────────────────────────── */
/** يستخرج الأسئلة من أشكال JSON المدعومة: مصفوفة، {questions}، أو خريطة مواد. */
export function collectQuestions(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.questions)) return data.questions;
  if (typeof data === 'object') {
    const fromMap = Object.values(data)
      .filter((value) => Array.isArray(value))
      .flat();
    if (fromMap.length) return fromMap;
    if (data.id && (data.prompt || data.question)) return [data];
  }
  return [];
}

/** يطبّع قائمة أسئلة ويُبقي غير الصالح منها للتقارير (id قد يكون فارغاً). */
export function normalizeAll(questions) {
  return (questions || [])
    .map((q) => normalizeQuestion(q))
    .filter(Boolean);
}

/** يجمع الأسئلة حسب subjectId. */
export function groupBySubject(questions) {
  const grouped = new Map();
  (questions || []).forEach((q) => {
    if (!q) return;
    const key = String(q.subjectId || '').trim();
    if (!key) return;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(q);
  });
  return grouped;
}

/** دمج بالمعرّف: الأسئلة الجديدة تتغلب على القديمة، والترتيب ثابت. */
export function mergeQuestions(existing = [], incoming = []) {
  const map = new Map();
  existing.forEach((q) => { if (q?.id) map.set(q.id, q); });
  incoming.forEach((q) => { if (q?.id) map.set(q.id, q); });
  return [...map.values()].sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

/** اسم ملف آمن لمادة. */
export function subjectFileName(subjectId) {
  return `${String(subjectId).replace(/[^A-Za-z0-9._-]/g, '_')}.json`;
}
