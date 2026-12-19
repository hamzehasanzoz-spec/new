import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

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
  shouldReduceMotion, scrollBehavior,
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

test('shouldReduceMotion يدمج الاختيار الداخلي مع إعداد النظام', () => {
  local.clear();
  let osReduces = false;
  const previous = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: osReduces });

  try {
    assert.equal(shouldReduceMotion(), false);
    assert.equal(scrollBehavior(), 'smooth');

    osReduces = true;
    assert.equal(shouldReduceMotion(), true, 'إعداد النظام يكفي');
    assert.equal(scrollBehavior(), 'auto');

    osReduces = false;
    local.set(MOTION_KEY, '1');
    assert.equal(shouldReduceMotion(), true, 'الاختيار الداخلي يكفي وحده');
    assert.equal(scrollBehavior(), 'auto');
  } finally {
    local.clear();
    globalThis.matchMedia = previous;
  }
});

test('scrollBehavior يتحمّل غياب matchMedia أو خطأها', () => {
  local.clear();
  const previous = globalThis.matchMedia;
  delete globalThis.matchMedia;
  try {
    assert.equal(scrollBehavior(), 'smooth');
    globalThis.matchMedia = () => { throw new Error('blocked'); };
    assert.equal(scrollBehavior(), 'smooth');
  } finally {
    globalThis.matchMedia = previous;
  }
});

test('كل تمرير برمجي يتبع scrollBehavior بدل smooth الثابت', () => {
  for (const file of [
    'src/App.jsx',
    'src/features/chat/ChatMessages.jsx',
    'src/components/ui/SwipeDeck.jsx',
  ]) {
    const source = read(file);
    assert.equal(/behavior:\s*'smooth'/.test(source), false, `${file} لا يفرض smooth`);
    assert.match(source, /scrollBehavior\(\)/, `${file} يستخدم scrollBehavior()`);
  }
});

test('Disclosure يتبع تفضيل التطبيق لا إعداد النظام فقط', () => {
  const source = read('src/components/ui/Disclosure.jsx');
  assert.match(source, /import \{ useMotionReduced \}/);
  assert.equal(/useReducedMotion/.test(source), false, 'لا يعتمد على الخطّاف الذي يقرأ النظام فقط');
});

test('MotionConfig يوقف الحركة بالكامل عند التفضيل الداخلي', () => {
  const source = read('src/main.jsx');
  assert.match(source, /reducedMotion=\{reduced \? 'always' : 'user'\}/);
  assert.match(source, /const reduced = useMotionReduced\(\)/);
  assert.equal(/useState\(isMotionReduced\)/.test(source), false, 'الخطّاف هو مصدر الحالة الوحيد');
});
