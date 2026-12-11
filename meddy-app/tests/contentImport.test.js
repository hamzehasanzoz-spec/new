import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCsv, rowsToQuestions, collectQuestions, normalizeAll,
  groupBySubject, mergeQuestions, subjectFileName,
} from '../scripts/content-core.mjs';

test('parseCsv يدعم الفواصل والأسطر داخل الخلايا والاقتباس', () => {
  const text = '\uFEFFid,prompt,explanation\r\nq1,"سؤال، فيه فاصلة","سطر\nثانٍ"\r\nq2,"علامة ""اقتباس""","شرح"\n';
  const rows = parseCsv(text);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], ['id', 'prompt', 'explanation']);
  assert.deepEqual(rows[1], ['q1', 'سؤال، فيه فاصلة', 'سطر\nثانٍ']);
  assert.deepEqual(rows[2], ['q2', 'علامة "اقتباس"', 'شرح']);
});

test('rowsToQuestions يقرأ العناوين العربية والخيارات والإجابة', () => {
  const rows = parseCsv([
    'المعرف,المادة,الموضوع,السؤال,الخيار1,الخيار2,الخيار3,الخيار4,الإجابة,الشرح,المصدر',
    'med-y1-anatomy-cell-q001,anatomy,الخلية,ما وحدة بناء الجسم؟,الخلية,النسيج,العضو,الجهاز,A,الخلية هي الوحدة الأساسية.,كتاب التشريح',
  ].join('\n'));
  const [q] = rowsToQuestions(rows);
  assert.equal(q.id, 'med-y1-anatomy-cell-q001');
  assert.equal(q.subjectId, 'anatomy');
  assert.equal(q.topic, 'الخلية');
  assert.equal(q.answer, 'A');
  assert.deepEqual(q.options, ['الخلية', 'النسيج', 'العضو', 'الجهاز']);
});

test('rowsToQuestions يتجاهل الخيارات الفارغة ويحافظ على الترتيب', () => {
  const rows = parseCsv([
    'id,subjectId,topic,prompt,option1,option2,option3,option4,option5,answer',
    'q1,anatomy,القلب,سؤال صالح؟,أ,ب,,, ,B',
  ].join('\n'));
  const [q] = rowsToQuestions(rows);
  assert.deepEqual(q.options, ['أ', 'ب']);
  assert.equal(q.answer, 'B');
});

test('rowsToQuestions يعيد مصفوفة فارغة لملف بلا صفوف بيانات', () => {
  assert.deepEqual(rowsToQuestions([]), []);
  assert.deepEqual(rowsToQuestions(parseCsv('id,prompt')), []);
});

test('collectQuestions يدعم المصفوفة وكائن questions وخريطة المواد', () => {
  const list = [{ id: 'a' }, { id: 'b' }];
  assert.equal(collectQuestions(list).length, 2);
  assert.equal(collectQuestions({ questions: list }).length, 2);
  assert.equal(collectQuestions({ anatomy: list, physiology: [{ id: 'c' }] }).length, 3);
  assert.equal(collectQuestions({ id: 'x', prompt: 'سؤال' }).length, 1);
  assert.equal(collectQuestions(null).length, 0);
});

test('normalizeAll يطبّع ويتجاهل المدخلات غير الصالحة', () => {
  const result = normalizeAll([
    { id: 'q1', subjectId: 'anatomy', prompt: 'سؤال', options: ['أ', 'ب', 'ج'], answer: 0 },
    null,
    'نص',
  ]);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'q1');
});

test('groupBySubject يجمع حسب subjectId ويتجاهل الفارغ', () => {
  const grouped = groupBySubject([
    { id: 'a', subjectId: 'anatomy' },
    { id: 'b', subjectId: 'anatomy' },
    { id: 'c', subjectId: 'physiology' },
    { id: 'd', subjectId: '' },
  ]);
  assert.equal(grouped.size, 2);
  assert.equal(grouped.get('anatomy').length, 2);
  assert.equal(grouped.get('physiology').length, 1);
});

test('mergeQuestions يحدّث بالمعرّف ويرتّب النتيجة', () => {
  const merged = mergeQuestions(
    [{ id: 'b', prompt: 'قديم' }, { id: 'a', prompt: 'أ' }],
    [{ id: 'b', prompt: 'جديد' }, { id: 'c', prompt: 'ج' }],
  );
  assert.deepEqual(merged.map((q) => q.id), ['a', 'b', 'c']);
  assert.equal(merged.find((q) => q.id === 'b').prompt, 'جديد');
});

test('subjectFileName يجعل الاسم آمناً للملفات', () => {
  assert.equal(subjectFileName('anatomy'), 'anatomy.json');
  assert.equal(subjectFileName('med/y3 anatomy'), 'med_y3_anatomy.json');
  assert.equal(subjectFileName('a:b*c'), 'a_b_c.json');
});
