import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  poolForSubject,
  buildSessions,
  buildStageChallenge,
  buildDailyChallenge,
  buildRapidActivity,
  buildMatchActivity,
  isSessionPassed,
  subjectProgress,
  sessionState,
} from '../src/features/learn/sessions.js';
import { getLevel, getMaxHearts, levelInfo, completeSession, buyStreakFreeze } from '../src/features/learn/progress.js';
import { dayKey, shiftDayKey } from '../src/lib/dateKey.js';

/* ── أدوات اختبار ─────────────────────────────────────────────────────────── */
function mcq(id) {
  return {
    id,
    type: 'mcq',
    prompt: `سؤال ${id}`,
    options: ['أ', 'ب', 'ج', 'د'],
    answer: 0,
    explanation: 'شرح',
  };
}

function subjectWith(count, id = 'sub') {
  return {
    id,
    ar: 'مادة اختبار',
    questions: Array.from({ length: count }, (_, i) => mcq(`${id}-q${i}`)),
  };
}

function termQuestion(term, def) {
  return {
    id: `term-${term}`,
    type: 'term',
    prompt: `ما التعريف الصحيح لمصطلح «${term}»؟`,
    options: [def, 'خطأ 1', 'خطأ 2', 'خطأ 3'],
    answer: 0,
    explanation: `${term}: ${def}`,
  };
}

/* ── المستوى والقلوب ──────────────────────────────────────────────────────── */
test('getLevel يبدأ من 1 ويزيد كل 150 XP', () => {
  assert.equal(getLevel(0), 1);
  assert.equal(getLevel(149), 1);
  assert.equal(getLevel(150), 2);
  assert.equal(getLevel(600), 5);
  assert.equal(getLevel(-50), 1);
});

test('getMaxHearts يتدرّج 5 → 8 حسب المستوى', () => {
  assert.equal(getMaxHearts(1), 5);
  assert.equal(getMaxHearts(4), 5);
  assert.equal(getMaxHearts(5), 6);
  assert.equal(getMaxHearts(9), 6);
  assert.equal(getMaxHearts(10), 7);
  assert.equal(getMaxHearts(15), 8);
  assert.equal(getMaxHearts(99), 8);
});

test('levelInfo يعيد نطاق المستوى ونسبة التقدّم', () => {
  const info = levelInfo(150);
  assert.equal(info.level, 2);
  assert.equal(info.start, 150);
  assert.equal(info.next, 300);
  assert.equal(info.pct, 0);
  assert.equal(info.maxHearts, 5);
  assert.equal(info.toNext, 150);

  const mid = levelInfo(225);
  assert.equal(mid.pct, 50);
  assert.equal(mid.toNext, 75);
});

/* ── بنك الأسئلة ──────────────────────────────────────────────────────────── */
test('poolForSubject يتعامل مع الفراغ ويُنقّي المدخلات', () => {
  assert.deepEqual(poolForSubject(null), []);
  assert.deepEqual(poolForSubject({}), []);

  const s = {
    id: 'x',
    questions: [
      mcq('a'),
      mcq('a'),                       // مكرّر
      { id: 'no-options', prompt: 'بلا خيارات' },
      null,
    ],
  };
  const pool = poolForSubject(s);
  assert.equal(pool.length, 1);
  assert.equal(pool[0].id, 'a');
});

/* ── بناء الجلسات ─────────────────────────────────────────────────────────── */
test('buildSessions يوزّع 20 سؤالاً على جلسات 8–12 ويحفظ كل الأسئلة', () => {
  const s = subjectWith(20);
  const sessions = buildSessions(s);
  assert.ok(sessions.length >= 2);
  sessions.forEach((session) => {
    assert.ok(session.questions.length >= 8 && session.questions.length <= 12,
      `جلسة ${session.id} فيها ${session.questions.length} سؤالاً`);
    assert.equal(session.subjectId, 'sub');
    assert.equal(session.passScore, 60);
    assert.equal(session.partial, false);
  });
  const total = sessions.reduce((acc, x) => acc + x.questions.length, 0);
  assert.equal(total, 20);
  const ids = new Set(sessions.map((x) => x.id));
  assert.equal(ids.size, sessions.length);
});

test('buildSessions ثابت (نفس الترتيب في كل مرة)', () => {
  const s = subjectWith(30);
  const a = buildSessions(s).map((x) => x.questions.map((q) => q.id).join(','));
  const b = buildSessions(s).map((x) => x.questions.map((q) => q.id).join(','));
  assert.deepEqual(a, b);
});

test('buildSessions يعطي جلسة جزئية عند نقص المحتوى', () => {
  const sessions = buildSessions(subjectWith(5));
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].questions.length, 5);
  assert.equal(sessions[0].partial, true);
  assert.deepEqual(buildSessions(subjectWith(0)), []);
});

/* ── التحديات والأنشطة ────────────────────────────────────────────────────── */
test('buildStageChallenge: 20 سؤالاً كحد أقصى ونجاح 80%', () => {
  const challenge = buildStageChallenge(subjectWith(40));
  assert.equal(challenge.questions.length, 20);
  assert.equal(challenge.passScore, 80);
  assert.equal(challenge.challenge, true);
  assert.equal(challenge.partial, false);

  const small = buildStageChallenge(subjectWith(6));
  assert.equal(small.questions.length, 6);
  assert.equal(small.partial, true);

  assert.equal(buildStageChallenge(subjectWith(0)), null);
});

test('buildDailyChallenge يجمع أسئلة المواد بلا تكرار', () => {
  const a = subjectWith(8, 'a');
  const b = subjectWith(8, 'b');
  const daily = buildDailyChallenge([a, b], 'faculty-x');
  assert.equal(daily.questions.length, 10);
  assert.equal(daily.passScore, 60);
  assert.equal(daily.daily, true);
  const ids = daily.questions.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);

  assert.equal(buildDailyChallenge([]), null);
});

test('buildRapidActivity يحتاج 3 أسئلة على الأقل ويعيد 10 كحد أقصى', () => {
  assert.equal(buildRapidActivity(subjectWith(2)), null);
  const rapid = buildRapidActivity(subjectWith(25));
  assert.equal(rapid.questions.length, 10);
  assert.equal(rapid.secondsPerQuestion, 15);
  assert.equal(rapid.type, 'rapid');
});

test('buildMatchActivity يبني أزواجاً من أسئلة المصطلحات فقط', () => {
  const subject = {
    id: 'm',
    questions: [
      termQuestion('قلب', 'عضو يضخّ الدم'),
      termQuestion('رئة', 'عضو التنفّس'),
      termQuestion('كبد', 'عضو الاستقلاب'),
      mcq('plain'),
    ],
  };
  const match = buildMatchActivity(subject);
  assert.equal(match.pairs.length, 3);
  assert.equal(match.type, 'match');
  match.pairs.forEach((p) => {
    assert.ok(p.left && p.right);
  });

  const few = { id: 'f', questions: [termQuestion('قلب', 'عضو')] };
  assert.equal(buildMatchActivity(few), null);
});

/* ── التقدّم والحالات ─────────────────────────────────────────────────────── */
test('subjectProgress يحسب المنجز والنسبة والسؤال التالي', () => {
  const s = subjectWith(20);
  const sessions = buildSessions(s);
  const completed = { [sessions[0].id]: { passed: true } };
  const p = subjectProgress(s, completed);
  assert.equal(p.total, sessions.length);
  assert.equal(p.passed, 1);
  assert.equal(p.pct, Math.round((1 / sessions.length) * 100));
  assert.equal(p.nextIndex, 1);
  assert.equal(p.allPassed, false);
  assert.equal(p.questions, 20);
});

test('isSessionPassed يعتبر السجل بلا passed مكتملاً', () => {
  assert.equal(isSessionPassed({ s1: {} }, 's1'), true);
  assert.equal(isSessionPassed({ s1: { passed: false } }, 's1'), false);
  assert.equal(isSessionPassed({}, 's1'), false);
  assert.equal(isSessionPassed(null, 's1'), false);
});

test('sessionState يرتّب done/current/available/locked', () => {
  const sessions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const completed = { a: { passed: true } };
  assert.equal(sessionState(sessions, completed, 0), 'done');
  assert.equal(sessionState(sessions, completed, 1), 'current');
  assert.equal(sessionState(sessions, completed, 2), 'locked');
  assert.equal(sessionState(sessions, {}, 0), 'current');
  assert.equal(sessionState(sessions, { a: { passed: true }, b: { passed: true } }, 0), 'done');
});

/* ── تجميد السلسلة ────────────────────────────────────────────────────────── */
const KEY = 'meddy_progress_v1';
function useMemoryStorage() {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
  return store;
}

function patchProgress(store, patch) {
  const p = JSON.parse(store.get(KEY));
  store.set(KEY, JSON.stringify({ ...p, ...patch }));
}

test('تجميد السلسلة يحفظ الـ streak عند تفويت يوم واحد', () => {
  const store = useMemoryStorage();
  // مفاتيح محلية (لا UTC) حتى لا يعتمد الاختبار على المنطقة الزمنية للجهاز.
  const twoDaysAgo = shiftDayKey(dayKey(), -2);

  completeSession('s1', { score: 100, xp: 10, passed: true });
  patchProgress(store, { freezes: 1, streak: { current: 4, longest: 4, lastActive: twoDaysAgo } });

  const r = completeSession('s2', { score: 100, xp: 10, passed: true });
  assert.equal(r.progress.streak.current, 5);
  assert.equal(r.progress.freezes, 0);
  assert.ok(r.progress.streak.freezeUsedAt);
});

test('بدون تجميد تعود السلسلة إلى 1 بعد تفويت يوم', () => {
  const store = useMemoryStorage();
  const twoDaysAgo = shiftDayKey(dayKey(), -2);

  completeSession('s1', { score: 100, xp: 10, passed: true });
  patchProgress(store, { freezes: 0, streak: { current: 9, longest: 9, lastActive: twoDaysAgo } });

  const r = completeSession('s2', { score: 100, xp: 10, passed: true });
  assert.equal(r.progress.streak.current, 1);
});

test('شراء التجميد: خصم الجواهر وحد أقصى 2', () => {
  const store = useMemoryStorage();
  completeSession('s1', { score: 100, xp: 10, passed: true });
  patchProgress(store, { gems: 100, freezes: 0 });

  assert.deepEqual(buyStreakFreeze(40), { ok: true, freezes: 1 });
  assert.equal(JSON.parse(store.get(KEY)).gems, 60);
  assert.deepEqual(buyStreakFreeze(40), { ok: true, freezes: 2 });
  assert.equal(buyStreakFreeze(40).reason, 'full');

  patchProgress(store, { freezes: 0, gems: 10 });
  assert.equal(buyStreakFreeze(40).reason, 'gems');
});
