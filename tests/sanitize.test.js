import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeAiText } from '../src/lib/sanitize.js';

test('sanitizeAiText يزيل وسوم HTML', () => {
  assert.equal(sanitizeAiText('<b>مرحبا</b>'), 'مرحبا');
});

test('sanitizeAiText يزيل روابط markdown', () => {
  assert.equal(sanitizeAiText('اذهب إلى [هنا](https://x.com)'), 'اذهب إلى هنا');
});

test('sanitizeAiText يزيل الخط العريض', () => {
  assert.equal(sanitizeAiText('هذا **مهم** جداً'), 'هذا مهم جداً');
});

test('sanitizeAiText يزيل العناوين', () => {
  assert.equal(sanitizeAiText('## العنوان\nالمحتوى'), 'العنوان\nالمحتوى');
});

test('sanitizeAiText يتعامل مع null', () => {
  assert.equal(sanitizeAiText(null), '');
  assert.equal(sanitizeAiText(undefined), '');
});