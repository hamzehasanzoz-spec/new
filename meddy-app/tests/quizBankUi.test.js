import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('بنك الأخطاء: حالة فارغة مصغّرة ونصوص مختصرة بلا تكرار قسم', () => {
  const src = read('src/components/QuizBank.jsx');
  assert.match(src, /import EmptyState from '\.\/ui\/EmptyState'/);
  assert.match(src, /description="أخطاؤك من الجلسات تُحفظ هنا لمراجعتها\."/);
  assert.match(src, /variant="compact"[\s\S]{0,200}title="لا أسئلة محفوظة بعد"/);
  assert.match(src, /description="أخطاؤك من الجلسات ستُجمع هنا تلقائياً\."/);
  assert.equal(src.includes('لا توجد أسئلة محفوظة بعد'), false);
  assert.equal(/<Panel className="p-10">/.test(src), false, 'لا بطاقة فارغة كبيرة');
  assert.match(src, /loading \? \(\s*<SkeletonList count=\{3\} \/>/, 'التحميل يعرض الهيكل مباشرة');
});
