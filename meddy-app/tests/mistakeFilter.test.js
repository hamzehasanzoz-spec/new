import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeArabic, filterMistakes } from '../src/lib/mistakeFilter.js';

const items = [
  { id: 'a', prompt: 'ما هو العَرَض الأكثر شيوعاً؟', explanation: 'ضيق النفس', times: 1, at: '2026-12-01' },
  { id: 'b', prompt: 'أي دواء يُستخدم في القلب؟', explanation: 'حاصرات بيتا', times: 4, at: '2026-12-03' },
  { id: 'c', prompt: 'تشخيص الأنيميا', explanation: 'نقص الحديد', times: 2, at: '2026-12-02' },
];

test('normalizeArabic يزيل التشكيل ويوحّد الهمزات', () => {
  assert.equal(normalizeArabic('  العَرَضْ  '), 'العرض');
  assert.equal(normalizeArabic('إلى'), 'الي');
  assert.equal(normalizeArabic('أنيميا'), 'انيميا');
  assert.equal(normalizeArabic('مـرض'), 'مرض');
  assert.equal(normalizeArabic(null), '');
});

test('filterMistakes يطابق مع تجاهل التشكيل', () => {
  assert.deepEqual(filterMistakes(items, { query: 'العرض' }).map((i) => i.id), ['a']);
  assert.deepEqual(filterMistakes(items, { query: 'ضيق' }).map((i) => i.id), ['a']);
});

test('filterMistakes يبحث في الشرح والمصدر أيضاً', () => {
  const extra = [{ id: 'x', prompt: 'س', explanation: 'شرح', source: 'مصدر خاص', at: '1' }];
  assert.deepEqual(filterMistakes(extra, { query: 'خاص' }).map((i) => i.id), ['x']);
});

test('filterMistakes بلا استعلام يرتّب الأحدث أولاً', () => {
  assert.deepEqual(filterMistakes(items).map((i) => i.id), ['b', 'c', 'a']);
});

test('filterMistakes يرتّب بالأكثر خطأً', () => {
  assert.deepEqual(
    filterMistakes(items, { sort: 'frequent' }).map((i) => i.id),
    ['b', 'c', 'a'],
  );
});

test('filterMistakes يتجاهل المدخلات غير الصالحة', () => {
  assert.deepEqual(filterMistakes(null, { query: 'x' }), []);
  assert.deepEqual(filterMistakes([null, { id: 'z' }], { query: '' }).map((i) => i.id), ['z']);
});
