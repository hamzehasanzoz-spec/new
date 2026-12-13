import { test } from 'node:test';
import assert from 'node:assert/strict';

const local = new Map();
globalThis.localStorage = {
  getItem: (k) => (local.has(k) ? local.get(k) : null),
  setItem: (k, v) => local.set(k, String(v)),
  removeItem: (k) => local.delete(k),
};

const attrs = new Map();
globalThis.document = {
  documentElement: {
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
  },
};

const events = [];
globalThis.window = {
  dispatchEvent: (event) => events.push(event),
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, opts) {
    this.type = type;
    this.detail = opts?.detail;
  }
};

const {
  MOTION_KEY, MOTION_EVENT, isMotionReduced, applyMotionPreference, setMotionReduced,
} = await import('../src/lib/motionPref.js');

test('الافتراضي هو الحركة الكاملة', () => {
  local.clear();
  assert.equal(isMotionReduced(), false);
});

test('setMotionReduced يحفظ الاختيار ويضع السمة ويُعلم', () => {
  local.clear();
  attrs.clear();
  events.length = 0;

  assert.equal(setMotionReduced(true), true);

  assert.equal(local.get(MOTION_KEY), '1');
  assert.equal(isMotionReduced(), true);
  assert.equal(attrs.has('data-reduce-motion'), true);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, MOTION_EVENT);
  assert.deepEqual(events[0].detail, { reduced: true });
});

test('setMotionReduced(false) يزيل السمة ويحفظ الصفر', () => {
  local.set(MOTION_KEY, '1');
  attrs.set('data-reduce-motion', '');

  assert.equal(setMotionReduced(false), true);

  assert.equal(local.get(MOTION_KEY), '0');
  assert.equal(isMotionReduced(), false);
  assert.equal(attrs.has('data-reduce-motion'), false);
});

test('applyMotionPreference يتجاهل غياب DOM', () => {
  assert.equal(applyMotionPreference(true, {}), false);
});

test('setMotionReduced يعيد false بلا تخزين', () => {
  const bare = { window: globalThis.window };
  assert.equal(setMotionReduced(true, bare), false);
});
