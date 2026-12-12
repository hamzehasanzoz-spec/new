import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_PASSWORD, validateNewPassword, looksLikeEmail,
} from '../src/lib/passwords.js';

test('validateNewPassword يرفض القصير وغير المتطابق', () => {
  assert.equal(validateNewPassword('', ''), 'short');
  assert.equal(validateNewPassword('12345', '12345'), 'short');
  assert.equal(validateNewPassword('123456', '1234567'), 'mismatch');
  assert.equal(validateNewPassword('123456', '123456'), '');
  assert.equal(validateNewPassword('كلمةمرور', 'كلمةمرور'), '');
  assert.equal(MIN_PASSWORD, 6);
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
