import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authErrorMessage } from '../src/lib/authErrors.js';

test('بيانات دخول خاطئة تُترجم إلى رسالة عربية', () => {
  assert.equal(
    authErrorMessage(new Error('Invalid login credentials')),
    'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
  );
});

test('البريد غير المؤكد له رسالة مخصّصة', () => {
  assert.match(authErrorMessage({ message: 'Email not confirmed' }), /تأكيد بريدك/);
});

test('البريد المسجّل مسبقاً يوجّه لتسجيل الدخول', () => {
  assert.match(authErrorMessage({ message: 'User already registered' }), /مسجّل بالفعل/);
});

test('أخطاء الشبكة تُترجم إلى رسالة اتصال', () => {
  assert.match(authErrorMessage(new TypeError('Failed to fetch')), /تعذر الاتصال بالخادم/);
});

test('أي خطأ آخر يعطي رسالة عامة بلا نص إنجليزي', () => {
  const msg = authErrorMessage(new Error('something odd'));
  assert.equal(msg, 'تعذر إكمال العملية. تحقق من بياناتك وحاول مجدداً.');
  assert.doesNotMatch(msg, /[A-Za-z]/);
});

test('قيمة فارغة لا تُسبب انفجاراً', () => {
  assert.equal(authErrorMessage(undefined), 'تعذر إكمال العملية. تحقق من بياناتك وحاول مجدداً.');
});
