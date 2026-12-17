import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STREAK_MILESTONES,
  streakMilestone,
  nextStreakMilestone,
  buildShareText,
  copyText,
  shareText,
} from '../src/lib/achievements.js';

test('معالم السلسلة تعيد المعلم نفسه فقط', () => {
  assert.deepEqual(STREAK_MILESTONES, [3, 7, 14, 30, 60, 100, 365]);
  for (const m of STREAK_MILESTONES) assert.equal(streakMilestone(m), m);
  for (const n of [0, 1, 2, 5, 29, 59, 364, 366]) assert.equal(streakMilestone(n), null);
  assert.equal(streakMilestone('7'), 7, 'يقبل النص الرقمي');
  assert.equal(streakMilestone(undefined), null);
});

test('المعلم التالي يتقدم ثم ينتهي بعد آخر معلم', () => {
  assert.equal(nextStreakMilestone(0), 3);
  assert.equal(nextStreakMilestone(2), 3);
  assert.equal(nextStreakMilestone(3), 7, 'عند المعلم نفسه يعرض التالي');
  assert.equal(nextStreakMilestone(100), 365);
  assert.equal(nextStreakMilestone(365), null);
  assert.equal(nextStreakMilestone(-5), 3);
});

test('نص المشاركة يحمل الإنجاز والتوقيع والرابط بلا أسطر فارغة', () => {
  const text = buildShareText({
    title: 'أكملت جلسة بنجاح',
    detail: 'النتيجة 80%',
    url: 'https://meddy-buddy.pages.dev',
  });
  assert.match(text, /^أكملت جلسة بنجاح\nالنتيجة 80%/);
  assert.match(text, /MEDDY BUDDY — دراستك الطبية في مسار واحد/);
  assert.match(text, /https:\/\/meddy-buddy\.pages\.dev$/);
  assert.equal(/\n{3,}/.test(text), false, 'لا فواصل زائدة');
});

test('نص المشاركة يتحمل الحقول الناقصة والمسافات', () => {
  const text = buildShareText({ title: '  سلسلة 7 أيام  ', detail: '   ' });
  assert.match(text, /^سلسلة 7 أيام/);
  assert.equal(text.includes('undefined'), false);
  assert.equal(text.includes('null'), false);
  assert.match(text, /MEDDY BUDDY/);
});

test('copyText ينجح ويفشل بأمان', async () => {
  const written = [];
  const okScope = { navigator: { clipboard: { writeText: async (t) => { written.push(t); } } } };
  assert.equal(await copyText('مرحباً', okScope), true);
  assert.deepEqual(written, ['مرحباً']);

  const denied = { navigator: { clipboard: { writeText: async () => { throw new Error('denied'); } } } };
  assert.equal(await copyText('x', denied), false);

  assert.equal(await copyText('x', { navigator: {} }), false);
  assert.equal(await copyText('x', {}), false);
});

test('shareText يفضّل Web Share ثم يعود للنسخ', async () => {
  const calls = [];
  const shared = {
    navigator: {
      share: async (payload) => { calls.push(payload); },
      clipboard: { writeText: async () => { throw new Error('should not copy'); } },
    },
  };
  assert.equal(await shareText({ title: 'إنجاز', text: 'نص', url: 'https://a.b', scope: shared }), 'shared');
  assert.deepEqual(calls, [{ title: 'إنجاز', text: 'نص', url: 'https://a.b' }]);

  const aborted = { navigator: { share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; } } };
  assert.equal(await shareText({ title: 't', text: 'x', scope: aborted }), 'cancelled');
});

test('shareText ينسخ عند غياب المشاركة أو فشلها', async () => {
  const copied = [];
  const noShare = { navigator: { clipboard: { writeText: async (t) => { copied.push(t); } } } };
  assert.equal(await shareText({ title: 't', text: 'نص', scope: noShare }), 'copied');
  assert.deepEqual(copied, ['نص']);

  const shareFails = {
    navigator: {
      share: async () => { throw new Error('unsupported'); },
      clipboard: { writeText: async (t) => { copied.push(t); } },
    },
  };
  assert.equal(await shareText({ title: 't', text: 'ثانٍ', scope: shareFails }), 'copied');
  assert.equal(copied.at(-1), 'ثانٍ');

  assert.equal(await shareText({ title: 't', text: 'x', scope: {} }), 'failed');
});
