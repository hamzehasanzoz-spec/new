import { test } from 'node:test';
import assert from 'node:assert/strict';

const { shouldWarnBeforeLeaving, bindLeaveGuard } = await import('../src/lib/leaveGuard.js');

function fakeTarget() {
  const listeners = new Map();
  return {
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type, fn) => {
      if (listeners.get(type) === fn) listeners.delete(type);
    },
    fire: (event) => listeners.get('beforeunload')?.(event),
    count: () => listeners.size,
  };
}

test('لا تحذير بلا عمل مفتوح', () => {
  assert.equal(shouldWarnBeforeLeaving(null), false);
  assert.equal(shouldWarnBeforeLeaving(undefined), false);
  assert.equal(shouldWarnBeforeLeaving({ type: 'جلسة' }), true);

  const target = fakeTarget();
  const stop = bindLeaveGuard(target, () => false);
  let prevented = false;
  const returned = target.fire({ preventDefault: () => { prevented = true; } });
  assert.equal(returned, undefined);
  assert.equal(prevented, false);
  stop();
  assert.equal(target.count(), 0);
});

test('التحذير يظهر أثناء العمل ويُفصل عند انتهائه', () => {
  const target = fakeTarget();
  let active = true;
  const stop = bindLeaveGuard(target, () => active);

  const event = { preventDefault: () => { event.prevented = true; }, returnValue: 'x' };
  const returned = target.fire(event);
  assert.equal(event.prevented, true);
  assert.equal(event.returnValue, '');
  assert.equal(returned, '');

  active = false;
  const quiet = { preventDefault: () => { quiet.prevented = true; } };
  assert.equal(target.fire(quiet), undefined);
  assert.ok(!quiet.prevented);

  stop();
  assert.equal(target.count(), 0);
});

test('bindLeaveGuard يتجاهل بيئة بلا DOM', () => {
  assert.doesNotThrow(() => bindLeaveGuard(null, () => true));
  assert.equal(typeof bindLeaveGuard(undefined, () => true), 'function');
});
