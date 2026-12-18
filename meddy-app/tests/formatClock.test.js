import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatClock } from '../src/lib/formatClock.js';

test('formatClock يحوّل الثواني إلى mm:ss', () => {
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(59), '00:59');
  assert.equal(formatClock(60), '01:00');
  assert.equal(formatClock(3599), '59:59');
  assert.equal(formatClock(3661), '61:01');
});

test('formatClock يتحمل المدخلات الشاذة', () => {
  assert.equal(formatClock(-10), '00:00');
  assert.equal(formatClock(undefined), '00:00');
  assert.equal(formatClock('90'), '01:30');
  assert.equal(formatClock(89.9), '01:29');
});
