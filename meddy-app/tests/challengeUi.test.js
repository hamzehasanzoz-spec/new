import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('تدرّب منسّق رفيع يوزّع اللوحات على مكوّنات مستقلة والمنطق في hook', () => {
  const src = read('src/features/challenge/ChallengeHub.jsx');
  assert.equal(src.includes("from '../../lib/supabase'"), false);
  assert.match(src, /useChallengeHub\(profile\)/);
  for (const mod of ['ReviewTodayPanel', 'WeakSubjectsPanel', 'DailyChallengePanel', 'SubjectChallenges', 'PracticePanel']) {
    assert.match(src, new RegExp(`<${mod}\\b`), `يستخدم ${mod}`);
  }
  assert.match(src, /<SessionPlayer/);
  assert.match(src, /<ActivityPlayer/);
  assert.ok(src.split('\n').length < 170, 'الشاشة بقيت قصيرة');
});

test('hook تدرّب يجمع الجلسات والمراجعة وإعادة المحاولة على الأخطاء', () => {
  const hook = read('src/features/challenge/useChallengeHub.js');
  assert.match(hook, /meddy-progress-change/);
  assert.match(hook, /meddy-srs-change/);
  assert.match(hook, /buildReviewSession\(\{ limit: 12 \}\)/);
  assert.match(hook, /buildFreeSession\(subject\)/);
  assert.match(hook, /buildStageChallenge\(subject\)/);
  assert.match(hook, /buildRapidActivity\(subject\)/);
  assert.match(hook, /buildMatchActivity\(subject\)/);
  assert.match(hook, /mode: 'retry'/);
  assert.match(hook, /requestAskCoach\(\{ question, subject: active\?\.subject \}\)/);
  assert.match(hook, /retryWrong/);
  assert.match(hook, /selectTrack/);
});

test('لوحة مراجعة اليوم تحتفظ بشرح الطابور وتوقّع السبعة أيام', () => {
  const src = read('src/features/challenge/ReviewTodayPanel.jsx');
  assert.match(src, /reviewQueue\.total > 0/);
  assert.match(src, /reviewQueue\.overdue > 0/);
  assert.match(src, /reviewQueue\.maturity\.fresh/);
  assert.match(src, /reviewQueue\.maturity\.learning/);
  assert.match(src, /reviewQueue\.maturity\.mature/);
  assert.match(src, /aria-label="الأسئلة المستحقة خلال الأيام السبعة القادمة"/);
  assert.match(src, /switchTab\('bank'\)/);
});

test('تحديات المواد والتدريب الحر يحافظان على الحالات الفارغة والقيود', () => {
  const subjects = read('src/features/challenge/SubjectChallenges.jsx');
  assert.match(subjects, /<EmptyState/);
  assert.match(subjects, /تفتح بعد إكمال الجلسات/);
  assert.match(subjects, /onStartChallenge\(subj\)/);
  assert.match(subjects, /<ShowMore/);

  const practice = read('src/features/challenge/PracticePanel.jsx');
  assert.match(practice, /disabled=\{!buildRapidActivity\(practiceSubject\)\}/);
  assert.match(practice, /disabled=\{!buildMatchActivity\(practiceSubject\)\}/);

  const daily = read('src/features/challenge/DailyChallengePanel.jsx');
  assert.match(daily, /مرة واحدة يومياً · بدون قلوب/);
  assert.match(daily, /dailyDone\.xp/);

  const weak = read('src/features/challenge/WeakSubjectsPanel.jsx');
  assert.match(weak, /if \(!weakSubjects\.length\) return null;/);
  assert.match(weak, /onStartFree\(subject\)/);
});
