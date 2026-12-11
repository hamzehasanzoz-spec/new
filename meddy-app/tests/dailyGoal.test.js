import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDailyGoal, setDailyGoal, getDailyProgress, completeSession,
} from '../src/features/learn/progress.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

function reset() {
  store.clear();
}

test('الهدف اليومي الافتراضي 30 XP', () => {
  reset();
  assert.equal(getDailyGoal(), 30);
  assert.deepEqual(getDailyProgress(), { xp: 0, goal: 30, pct: 0, done: false });
});

test('تعديل الهدف يُحفظ ويُقيّد بين 10 و200', () => {
  reset();
  assert.equal(setDailyGoal(50), 50);
  assert.equal(getDailyGoal(), 50);
  assert.equal(setDailyGoal(1), 10);
  assert.equal(setDailyGoal(999), 200);
});

test('تقدّم الهدف يزيد مع XP الجلسات ويُعلَم عند الاكتمال', () => {
  reset();
  setDailyGoal(30);

  const r1 = completeSession('s1', { score: 80, xp: 12, passed: true });
  assert.equal(r1.awardedXp, 12);
  assert.deepEqual(getDailyProgress(), { xp: 12, goal: 30, pct: 40, done: false });

  completeSession('s2', { score: 90, xp: 18, passed: true });
  assert.deepEqual(getDailyProgress(), { xp: 30, goal: 30, pct: 100, done: true });

  // إعادة نفس الجلسة لا تضيف XP
  const again = completeSession('s2', { score: 100, xp: 18, passed: true });
  assert.equal(again.awardedXp, 0);
  assert.equal(getDailyProgress().xp, 30);
});
