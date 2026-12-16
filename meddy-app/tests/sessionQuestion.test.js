import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import { optionLetter, sessionPurpose } from '../src/features/learn/sessionCopy.js';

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

test('شاشة السؤال: شارات خيارات واختصارات وتقدّم مقسّم وh1', () => {
  const src = safeRead(join(root, 'src/features/learn/SessionPlayer.jsx'));
  assert.match(src, /optionLetter\(i\)/, 'شارة حرف لكل خيار');
  assert.match(src, /aria-keyshortcuts=\{String\(i \+ 1\)\}/, 'اختصار رقمي معلن لكل خيار');
  assert.match(src, /<kbd[^>]*>1<\/kbd>[\s\S]{0,400}<kbd[^>]*>Enter<\/kbd>/, 'تلميح 1–4 وEnter');
  assert.match(src, /aria-label="تقدّم الجلسة"/, 'شريط تقدّم مقسّم مُعلن');
  assert.match(src, /<h1 className="sr-only">سؤال/, 'عنوان h1 مخفي لشاشة السؤال');
  assert.match(src, /<h1 className="text-2xl font-extrabold text-content">\{title\}<\/h1>/, 'عنوان النتيجة h1');
  assert.match(src, /\{purpose\}/, 'سطر «لماذا هذه الجلسة؟»');
});

test('شاشة السؤال: «لا أعرف» بلا خسارة قلب والشرح يظهر للصحيح والخطأ', () => {
  const src = safeRead(join(root, 'src/features/learn/SessionPlayer.jsx'));
  assert.match(src, /لا أعرف — اعرض الإجابة/);
  assert.match(src, /submit\(false, null, \{ skipped: true \}\)/, '«لا أعرف» يسجّل خطأً صريحاً');
  assert.match(src, /!skipped && !noHearts && !heartLostRef\.current/, 'التخطي لا يستهلك قلباً');
  assert.match(src, /\{feedback && \(\s*<m\.div/, 'صندوق الشرح يظهر لكل إجابة');
  assert.match(src, /إجابة صحيحة — لماذا؟/, 'تأكيد الشرح عند الإجابة الصحيحة');
  assert.match(src, /الإجابة الصحيحة: \{correctLabel\(question\)\}/, 'إظهار الإجابة الصحيحة نصاً');
});
