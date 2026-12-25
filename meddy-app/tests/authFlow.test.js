import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_PASSWORD, validateNewPassword, looksLikeEmail,
} from '../src/lib/passwords.js';

test('validateNewPassword يرفض القصير والضعيف وغير المتطابق', () => {
  assert.equal(validateNewPassword('', ''), 'short');
  assert.equal(validateNewPassword('1234567', '1234567'), 'short');
  assert.equal(validateNewPassword('12345678', '12345678'), 'weak');
  assert.equal(validateNewPassword('password1', 'password1'), 'weak');
  assert.equal(validateNewPassword('aaaaaaaa', 'aaaaaaaa'), 'weak');
  assert.equal(validateNewPassword('Strong!Pass9', 'Strong!Pass8'), 'mismatch');
  assert.equal(validateNewPassword('Strong!Pass9', 'Strong!Pass9'), '');
  assert.equal(validateNewPassword('كلمةمرور', 'كلمةمرور'), '');
  assert.equal(MIN_PASSWORD, 8);
  assert.equal(validateNewPassword(null, null), 'short');
});

test('looksLikeEmail يقبل الصيغ المعقولة فقط', () => {
  assert.equal(looksLikeEmail('student@med.edu'), true);
  assert.equal(looksLikeEmail('  a.b+tag@uni.ac.uk  '), true);
  assert.equal(looksLikeEmail('a@b'), false);
  assert.equal(looksLikeEmail('a b@c.com'), false);
  assert.equal(looksLikeEmail('@x.com'), false);
  assert.equal(looksLikeEmail('x.com'), false);
  assert.equal(looksLikeEmail(''), false);
  assert.equal(looksLikeEmail(null), false);
});
