import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import { optionLetter, sessionPurpose, answerLabel, correctLabel } from '../src/features/learn/sessionCopy.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('optionLetter يعطي شارات عربية متتابعة للخيارات', () => {
  assert.deepEqual([0, 1, 2, 3].map(optionLetter), ['أ', 'ب', 'ج', 'د']);
  assert.equal(optionLetter(4), 'هـ');
  assert.equal(optionLetter(9), '10');
});

test('sessionPurpose يشرح سبب الجلسة لكل نمط', () => {
  assert.match(sessionPurpose('normal', { size: 10, passScore: 60 }), /جلسة من مسارك: 10 أسئلة والنجاح 60%/);
  assert.match(sessionPurpose('review'), /جدول التذكّر/);
  assert.match(sessionPurpose('retry'), /أخطأت فيها/);
  assert.match(sessionPurpose('challenge', { size: 20, passScore: 80 }), /20 سؤالاً والنجاح 80%/);
  assert.match(sessionPurpose('daily'), /مرة واحدة يومياً/);
  assert.match(sessionPurpose('free'), /بدون قلوب وبدون XP/);
});

test('answerLabel وcorrectLabel يعرضان نص الإجابة لكل نوع', () => {
  assert.equal(answerLabel({ type: 'tf', answer: true }, 0), 'صح');
  assert.equal(answerLabel({ type: 'tf', answer: true }, 1), 'خطأ');
  assert.equal(answerLabel({ type: 'mcq', options: ['أ', 'ب'] }, 1), 'ب');
  assert.equal(answerLabel({ type: 'mcq', options: ['أ', 'ب'] }, null), '—');
  assert.equal(answerLabel({ type: 'matching' }, 0), 'مطابقة');
  assert.equal(correctLabel({ type: 'tf', answer: false }), 'خطأ');
  assert.equal(correctLabel({ type: 'mcq', options: ['أ', 'ب'], answer: 0 }), 'أ');
  assert.equal(
    correctLabel({ type: 'matching', pairs: [{ left: 'A', right: '1' }, { left: 'B', right: '2' }] }),
    'A → 1 · B → 2',
  );
  assert.equal(correctLabel({ type: 'term' }), '—');
});

test('شاشة السؤال: شارات خيارات واختصارات وتقدّم مقسّم وh1', () => {
  const src = safeRead(join(root, 'src/features/learn/SessionQuestionView.jsx'));
  assert.match(src, /optionLetter\(i\)/, 'شارة حرف لكل خيار');
  assert.match(src, /aria-keyshortcuts=\{String\(i \+ 1\)\}/, 'اختصار رقمي معلن لكل خيار');
  assert.match(src, /<kbd[^>]*>1<\/kbd>[\s\S]{0,400}<kbd[^>]*>Enter<\/kbd>/, 'تلميح 1–4 وEnter');
  assert.match(src, /aria-label="تقدّم الجلسة"/, 'شريط تقدّم مقسّم مُعلن');
  assert.match(src, /<h1 className="sr-only">سؤال/, 'عنوان h1 مخفي لشاشة السؤال');
  assert.match(src, /\{purpose\}/, 'سطر «لماذا هذه الجلسة؟»');

  const result = safeRead(join(root, 'src/features/learn/SessionResult.jsx'));
  assert.match(result, /<h1 className="text-2xl font-extrabold text-content">\{title\}<\/h1>/, 'عنوان النتيجة h1');
});

test('شاشة السؤال: «لا أعرف» بلا خسارة قلب والشرح يظهر للصحيح والخطأ', () => {
  const view = safeRead(join(root, 'src/features/learn/SessionQuestionView.jsx'));
  const engine = safeRead(join(root, 'src/features/learn/useSessionPlayer.js'));
  assert.match(view, /لا أعرف — اعرض الإجابة/);
  assert.match(view, /onSubmit\(false, null, \{ skipped: true \}\)/, '«لا أعرف» يسجّل خطأً صريحاً');
  assert.match(engine, /!skipped && !noHearts && !heartLostRef\.current/, 'التخطي لا يستهلك قلباً');
  assert.match(view, /\{feedback && \(\s*<m\.div/, 'صندوق الشرح يظهر لكل إجابة');
  assert.match(view, /إجابة صحيحة — لماذا؟/, 'تأكيد الشرح عند الإجابة الصحيحة');
  assert.match(view, /الإجابة الصحيحة: \{correctLabel\(question\)\}/, 'إظهار الإجابة الصحيحة نصاً');
});
