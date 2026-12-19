import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { friendlyError, friendlyMessage, friendlyAction } from '../src/lib/friendlyError.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('الانقطاع يُبلَّغ أولاً حتى لو حمل الخطأ نصاً آخر', () => {
  const result = friendlyError(new TypeError('Failed to fetch'), { offline: true });
  assert.equal(result.kind, 'offline');
  assert.match(result.message, /الشبكة/);
  assert.equal(result.retryable, true);
});

test('المهلة تُشرح بلا كلمة abort', () => {
  const result = friendlyError('استغرقت الاستجابة وقتاً طويلاً. حاول مرة أخرى.', { offline: false });
  assert.equal(result.kind, 'timeout');
  assert.equal(result.retryable, true);
});

test('الازدحام 429 يطلب الانتظار', () => {
  const result = friendlyError('الطلبات كثيرة الآن. انتظر قليلاً ثم أعد المحاولة.', { offline: false });
  assert.equal(result.kind, 'busy');
  assert.match(result.message, /لحظات/);
});

test('انتهاء الجلسة لا يعرض زر إعادة المحاولة', () => {
  const result = friendlyError(new Error('فشل الاتصال (401)'), { offline: false });
  assert.equal(result.kind, 'auth');
  assert.equal(result.retryable, false);
});

test('أعطال المزوّد لا تكشف أسماءه في نص الطالب', () => {
  const result = friendlyError(new Error('تعذر الاتصال بجميع المزودين - groq: HTTP 502'), { offline: false });
  assert.equal(result.kind, 'server');
  assert.equal(/groq|502|HTTP/.test(result.message), false);
});

test('فشل الشبكة يُصاغ كتعذّر وصول', () => {
  const result = friendlyError(new TypeError('Failed to fetch'), { offline: false });
  assert.equal(result.kind, 'network');
});

test('رسالة عربية قصيرة آمنة تُعرض كما هي', () => {
  const result = friendlyError('الرسالة فارغة', { offline: false });
  assert.equal(result.kind, 'info');
  assert.equal(result.message, 'الرسالة فارغة');
});

test('الرسالة التقنية لا تصل إلى الطالب أبداً', () => {
  const cases = [
    'Cannot read properties of undefined (reading map)',
    'TypeError: x is not a function at App.jsx:12',
    '{"error":"internal"}',
    'نص عربي طويل ' + 'ن'.repeat(120),
  ];
  for (const value of cases) {
    const result = friendlyError(value, { offline: false });
    assert.equal(result.kind, 'unknown', value);
    assert.equal(result.message.includes(value.slice(0, 10)), false);
  }
});

test('friendlyMessage يجمع العنوان والرسالة لاستخدامه في toast', () => {
  assert.match(friendlyMessage(new Error('فشل الاتصال (503)'), { offline: false }), /^المساعد غير متاح مؤقتاً — /);
});

test('friendlyAction يسمّي العملية الفاشلة بلا نص تقني', () => {
  const offline = friendlyAction('حذف المحادثة', new Error('Failed to fetch'), { offline: false });
  assert.match(offline, /^تعذّر حذف المحادثة — تحقّق من الاتصال/);

  const server = friendlyAction('حفظ التقرير', new Error('فشل الاتصال (500)'), { offline: false });
  assert.equal(server.includes('500'), false);
  assert.match(server, /^تعذّر حفظ التقرير — /);

  const auth = friendlyAction('مزامنة التقدّم', new Error('JWT expired'), { offline: false });
  assert.match(auth, /سجّل الدخول من جديد/);

  const safe = friendlyAction('تنزيل الملف', new Error('لا يوجد رابط لهذا الملف'), { offline: false });
  assert.equal(safe, 'تعذّر تنزيل الملف — لا يوجد رابط لهذا الملف');
});

test('friendlyAction بلا اسم عملية يعود إلى friendlyMessage', () => {
  assert.equal(
    friendlyAction('', new Error('Failed to fetch'), { offline: false }),
    friendlyMessage(new Error('Failed to fetch'), { offline: false }),
  );
});

/* ── التكامل مع الشاشات ──────────────────────────────────────────────────── */
test('الدردشة لا تكتب التفاصيل التقنية في المحادثة وتعطي إعادة محاولة حقيقية', () => {
  const chat = read('src/features/chat/useChatCoach.js');
  assert.match(chat, /friendlyError\(err\)/);
  assert.equal(chat.includes('عذراً، حدث خطأ: '), false, 'لم تعد تكتب الخطأ داخل الفقاعة');
  assert.match(chat, /const retryLast = \(\) => \{/, 'إعادة المحاولة تعيد الطلب نفسه');
  assert.match(chat, /setPending\(null\)/, 'تنجح المحاولة فتُفرَّغ الرسالة المعلّقة');

  const messages = read('src/features/chat/ChatMessages.jsx');
  assert.match(messages, /onRetry=\{chatError\.retryable && pending \? retryLast : undefined\}/);
});

test('الامتحان يعرض خطأ مفهوماً ويشرح الدفعات الناقصة', () => {
  const hook = read('src/features/exam/useExam.js');
  const setup = read('src/features/exam/ExamSetup.jsx');
  const running = read('src/features/exam/ExamRunning.jsx');
  assert.match(hook, /setError\(friendlyError\(err\)\)/);
  assert.match(setup, /title=\{error\.title\}/);
  assert.match(setup, /onRetry=\{error\.retryable \? handleStart : undefined\}/);
  assert.match(running, /تعذّر تحميل بعض الأسئلة/);
});
