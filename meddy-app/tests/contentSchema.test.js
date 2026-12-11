import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeQuestion, validateQuestion, validateSubjectContent,
  MIN_OPTIONS,
} from '../src/content/schema.js';

function mcq(extra = {}) {
  return {
    id: 'med-y3-anatomy-heart-q001',
    faculty: 'medicine',
    year: 3,
    subjectId: 'anatomy',
    topic: 'القلب',
    type: 'mcq',
    difficulty: 2,
    prompt: 'ما الشريان الذي يغذي الجدار الأمامي للقلب؟',
    options: ['الشريان الأمامي البيني', 'الشريان التاجي الأيمن', 'الشريان الرئوي', 'الشريان الأبهري'],
    answer: 'A',
    explanation: 'الشريان الأمامي البيني فرع من الشريان التاجي الأيسر ويغذي الجدار الأمامي.',
    source: 'تشريح غراي',
    tags: 'heart, anatomy',
    ...extra,
  };
}

test('normalizeQuestion يحوّل إجابة الحرف إلى فهرس', () => {
  const q = normalizeQuestion(mcq({ answer: 'b' }));
  assert.equal(q.answer, 1);
  assert.equal(q.type, 'mcq');
  assert.deepEqual(q.tags, ['heart', 'anatomy']);
  assert.equal(q.version, 1);
});

test('normalizeQuestion يقبل إجابة بالنص المطابق لخيار', () => {
  const q = normalizeQuestion(mcq({ answer: 'الشريان الرئوي' }));
  assert.equal(q.answer, 2);
});

test('normalizeQuestion يحوّل صح/خطأ إلى خيارين وإجابة رقمية', () => {
  const trueQ = normalizeQuestion({
    id: 'med-y1-physio-cell-q001', subjectId: 'physiology', topic: 'الخلية',
    type: 'tf', prompt: 'الخلية وحدة بناء أساسية؟', answer: 'صح',
    explanation: 'الخلية هي الوحدة الأساسية للحياة.',
  });
  assert.deepEqual(trueQ.options, ['صح', 'خطأ']);
  assert.equal(trueQ.answer, 0);

  const falseQ = normalizeQuestion({
    id: 'med-y1-physio-cell-q002', subjectId: 'physiology', topic: 'الخلية',
    type: 'tf', prompt: 'الخلية لا تحتوي نواة؟', answer: false,
    explanation: 'معظم الخلايا حقيقية النواة تحتوي نواة.',
  });
  assert.equal(falseQ.answer, 1);
});

test('validateQuestion يقبل سؤالاً صالحاً', () => {
  const result = validateQuestion(mcq());
  assert.equal(result.ok, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.question.answer, 0);
});

test('validateQuestion يرفض الشرح الناقص والخيارات المكررة', () => {
  const result = validateQuestion(mcq({
    options: ['أ', 'أ', 'ج', 'د'],
    explanation: 'قصير',
  }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('الشرح')));
  assert.ok(result.errors.some((e) => e.includes('مكررة')));
});

test('validateQuestion يرفض الإجابة خارج نطاق الخيارات', () => {
  const result = validateQuestion(mcq({ answer: 'E' }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('answer')));
});

test('validateQuestion يرفض عدد خيارات أقل من الحد', () => {
  const result = validateQuestion(mcq({ options: ['أ', 'ب'], answer: 0 }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes(`${MIN_OPTIONS}`)));
});

test('validateQuestion ينبّه عند غياب المصدر والوسوم', () => {
  const result = validateQuestion(mcq({ source: '', tags: [] }));
  assert.equal(result.ok, true);
  assert.equal(result.warnings.length, 2);
});

test('validateSubjectContent يكتشف المعرّفات المكررة وعدم تطابق المادة', () => {
  const result = validateSubjectContent({
    subjectId: 'anatomy',
    questions: [
      mcq(),
      mcq(),
      mcq({ id: 'med-y3-anatomy-heart-q009', subjectId: 'physiology' }),
    ],
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('id مكرر')));
  assert.ok(result.errors.some((e) => e.includes('لا يطابق')));
  assert.equal(result.stats.total, 1);
});

test('validateSubjectContent ينبّه على موضوع صغير ومادة صغيرة', () => {
  const result = validateSubjectContent(
    { subjectId: 'anatomy', questions: [mcq()] },
    { minPerTopic: 8, minPerSubject: 20 },
  );
  assert.equal(result.ok, true);
  assert.ok(result.warnings.some((w) => w.includes('الموضوع')));
  assert.ok(result.warnings.some((w) => w.includes('المادة')));
  assert.equal(result.stats.topicCount, 1);
  assert.deepEqual(result.stats.topics, { القلب: 1 });
});

test('validateSubjectContent يرفض questions غير مصفوفة', () => {
  const result = validateSubjectContent({ subjectId: 'anatomy', questions: null });
  assert.equal(result.ok, false);
  assert.equal(result.questions.length, 0);
});
