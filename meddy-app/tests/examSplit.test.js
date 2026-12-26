import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import {
  buildInitialBatches,
  buildWrongList,
  computeExamMetrics,
} from '../src/features/exam/examRunHelpers.js';
import { remainingSeconds } from '../src/features/exam/useExamTimer.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('useExam منسّق رفيع يجمع إعداد القوائم والمؤقت ومساعدات التشغيل', () => {
  const src = read('src/features/exam/useExam.js');
  assert.match(src, /import useExamSetup from '\.\/useExamSetup'/);
  assert.match(src, /import useExamTimer from '\.\/useExamTimer'/);
  assert.match(src, /import \{ buildInitialBatches, buildWrongList, computeExamMetrics \} from '\.\/examRunHelpers'/);
  assert.match(src, /const timerRef = useExamTimer\(\{/);
  assert.match(src, /useExamSetup\(\{ profile \}\)/);
  assert.equal(/useEffect\b/.test(src), false, 'المؤثرات في الوحدات المستقلة');
  assert.equal(/useRef\b/.test(src), false, 'المراجع في useExamTimer');
  assert.equal(/fetch\('/.test(src), false, 'النداء الشبكي في examApi');
  assert.equal(/\.from\('subjects'\)/.test(src), false, 'جلب المواد في useExamSetup');
});

test('examApi يولّد الدفعات ويتحقق من الجلسة والمادة والاستجابة', () => {
  const api = read('src/features/exam/examApi.js');
  assert.match(api, /export async function generateQuizBatch\(\{/);
  assert.match(api, /supabase\.auth\.getSession\(\)/);
  assert.match(api, /if \(!freshSession\?\.access_token\) throw new Error\('انتهت الجلسة'\)/);
  assert.match(api, /if \(!subject\) throw new Error\('الرجاء اختيار أو كتابة اسم المادة'\)/);
  assert.match(api, /fetch\(apiUrl\('\/api\/generate-quiz'\)/);
  assert.match(api, /if \(!res\.ok\) throw new Error/);
  assert.match(api, /if \(!data\.questions\?\.length\) throw new Error\('لم يتم توليد أسئلة'\)/);
  assert.match(api, /return data\.questions;/);
});

test('useExamSetup يجلب المواد والأساتذة ويحفظ أخطاء الإعداد بلا إعادة محاولة مضلّلة', () => {
  const hook = read('src/features/exam/useExamSetup.js');
  assert.match(hook, /export default function useExamSetup\(\{ profile \}\)/);
  assert.match(hook, /if \(!profile\?\.faculty_slug\) return;/);
  assert.match(hook, /if \(subError\) throw subError/);
  assert.match(hook, /if \(profError\) throw profError/);
  assert.match(hook, /setSetupError\(\{ \.\.\.friendlyError\(err\), retryable: false \}\)/);
  assert.match(hook, /const generateBatch = \(count, exclude\) => generateQuizBatch\(\{/);
  assert.match(hook, /subject, useFiles, selectedProf, count, exclude/);
  assert.match(hook, /setLoading\(false\)/);
});

test('useExamTimer يعتمد موعداً مطلقاً ويعوّض توقّف المؤقتات في الخلفية', () => {
  const timer = read('src/features/exam/useExamTimer.js');
  assert.match(timer, /export default function useExamTimer\(\{/);
  assert.match(timer, /export function remainingSeconds\(deadline, now = Date\.now\(\)\)/);
  assert.match(timer, /const timerRef = useRef\(null\)/);
  assert.match(timer, /const autoSubmittingRef = useRef\(false\)/);
  assert.match(timer, /const handleAutoSubmitRef = useRef\(handleAutoSubmit\)/);
  assert.match(timer, /handleAutoSubmitRef\.current = handleAutoSubmit/);
  assert.match(timer, /const deadline = Date\.now\(\) \+ initial \* 1000/);
  assert.match(timer, /const next = remainingSeconds\(deadline\)/);
  assert.match(timer, /setInterval\(tick, 250\)/);
  assert.match(timer, /return \(\) => clearInterval\(timerRef\.current\)/);
  assert.match(timer, /if \(timeLeft === 0 && !autoSubmittingRef\.current\)/);
  assert.match(timer, /autoSubmittingRef\.current = true/);
  assert.match(timer, /handleAutoSubmitRef\.current\?\.\(\)/);
  assert.match(timer, /if \(stage !== 'running'\)/);
  assert.match(timer, /\}, \[stage\]\);/);
});

test('remainingSeconds يحسب المتبقي حتى موعد مطلق ولا يصبح سالباً', () => {
  assert.equal(remainingSeconds(1_000_000, 1_000_000), 0);
  assert.equal(remainingSeconds(1_000_000, 999_999), 1);
  assert.equal(remainingSeconds(1_000_000, 999_001), 1);
  assert.equal(remainingSeconds(1_000_000, 990_000), 10);
  assert.equal(remainingSeconds(1_000_000, 1_005_000), 0);
  assert.equal(remainingSeconds(Number.NaN, 1_000), 0);
  assert.equal(remainingSeconds(1_000, Number.NaN), 0);
});

test('examRunHelpers: دفعات البداية وقائمة الأخطاء وقياسات النتيجة', () => {
  assert.deepEqual(buildInitialBatches([10, 10, 5]), [
    { size: 10, status: 'loading' },
    { size: 10, status: 'pending' },
    { size: 5, status: 'pending' },
  ]);
  assert.deepEqual(buildInitialBatches([]), []);

  const wrong = buildWrongList(
    [
      { q: 'س1', options: ['أ', 'ب'], correct: 1, explanation: 'لأن' },
      { q: 'س2', options: ['ج', 'د'], correct: 0 },
    ],
    [0, 1],
  );
  assert.deepEqual(wrong, [
    {
      question: 'س1',
      options: ['أ', 'ب'],
      correctIndex: 1,
      userAnswerIndex: 0,
      explanation: 'لأن',
    },
    {
      question: 'س2',
      options: ['ج', 'د'],
      correctIndex: 0,
      userAnswerIndex: 1,
      explanation: '',
    },
  ]);

  const metrics = computeExamMetrics({
    questions: [{ correct: 1 }, { correct: 2 }, { correct: 0 }, { correct: 1 }],
    answers: [1, 0, 0, -1],
    flagged: [true, false, true, false],
    totalTime: 600,
    timeLeft: 300,
  });
  assert.deepEqual(metrics, {
    score: 2,
    total: 4,
    percentage: 50,
    timeUsed: 300,
    answered: 3,
    flagged: 2,
    minutes: 5,
    passed: false,
  });

  const empty = computeExamMetrics({
    questions: [], answers: [], flagged: [], totalTime: 0, timeLeft: 0,
  });
  assert.equal(empty.percentage, 0);
  assert.equal(empty.timeUsed, 0);
});
