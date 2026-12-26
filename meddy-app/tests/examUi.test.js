import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import {
  EXAM_PRESETS,
  BATCH_SIZE,
  buildBatchPlan,
  formatExamDate,
  buildSubjectReport,
  scoreExam,
  buildRetryQuestions,
} from '../src/features/exam/examUtils.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('شاشة الامتحان منسّق رفيع والمنطق في useExam', () => {
  const src = read('src/components/Exam.jsx');
  assert.equal(src.includes("from '../lib/supabase'"), false);
  assert.match(src, /useExam\(\{ profile, setActiveWork \}\)/);
  for (const mod of ['ExamLoading', 'ExamSetup', 'ExamPaused', 'ExamRunning']) {
    assert.match(src, new RegExp(`<${mod}\\b`), `يستخدم ${mod}`);
  }
  assert.match(src, /<ExamResults/);
  assert.ok(src.split('\n').length < 90, 'المنسّق بقي قصيراً');
});

test('hook الامتحان يحتفظ بتوليد الدفعات والحفظ المحلي وإعادة المحاولة', () => {
  const hook = read('src/features/exam/useExam.js');
  const api = read('src/features/exam/examApi.js');
  const run = read('src/features/exam/examRunHelpers.js');
  assert.match(hook, /buildBatchPlan\(total\)/);
  assert.match(api, /fetch\(apiUrl\('\/api\/generate-quiz'\)/);
  assert.match(run, /scoreExam\(questions, answers\)/);
  assert.match(hook, /saveManyWrongAnswers\(freshSession\.user\.id, wrongList, subject, 'محاكاة امتحان'\)/);
  assert.match(hook, /saveExamResult\(\{/);
  assert.match(hook, /buildRetryQuestions\(result\?\.wrong\)/);
  assert.match(hook, /confirmDialog\(/);
  assert.match(hook, /logActivity\(s\.user\.id, 'exam'\)/);
});

test('مساعدات الامتحان النقية: الخطة والتقرير والتصحيح وإعادة المحاولة', () => {
  assert.deepEqual(EXAM_PRESETS.map((p) => p.numQuestions), [30, 50, 100]);
  assert.equal(BATCH_SIZE, 10);
  assert.deepEqual(buildBatchPlan(30), [10, 10, 10]);
  assert.deepEqual(buildBatchPlan(25), [10, 10, 5]);
  assert.deepEqual(buildBatchPlan(0), []);

  assert.equal(formatExamDate('bad'), '');
  assert.equal(formatExamDate('2026-12-19T10:00:00.000Z').includes('/'), true);

  const report = buildSubjectReport([
    { subject: 'تشريح', percentage: 80, timeUsed: 600 },
    { subject: 'تشريح', percentage: 60, timeUsed: 1200 },
    { subject: 'فسيولوجيا', percentage: 70, timeUsed: 300 },
  ]);
  assert.equal(report.length, 2);
  assert.equal(report[0].subject, 'تشريح');
  assert.equal(report[0].count, 2);
  assert.equal(report[0].average, 70);
  assert.equal(report[0].minutes, 15);
  assert.equal(report[1].subject, 'فسيولوجيا');

  assert.equal(scoreExam([{ correct: 1 }, { correct: 2 }], [1, 0]), 1);
  assert.deepEqual(buildRetryQuestions(null), []);
  assert.deepEqual(
    buildRetryQuestions([{ question: 'س', options: ['أ', 'ب'], correctIndex: 1, explanation: 'لأن' }]),
    [{ q: 'س', options: ['أ', 'ب'], correct: 1, explanation: 'لأن' }],
  );
});

test('آخر سؤال يسلّم الامتحان والمؤقت يستخدم أحدث الإجابات', () => {
  const running = read('src/features/exam/ExamRunning.jsx');
  assert.match(running, /const handleNext = \(\) => \{[\s\S]{0,80}handleSubmit\(\)/);
  assert.match(running, /onClick=\{handleNext\}/);

  const hook = read('src/features/exam/useExam.js');
  const timer = read('src/features/exam/useExamTimer.js');
  assert.match(timer, /handleAutoSubmitRef\.current = handleAutoSubmit/);
  assert.match(timer, /handleAutoSubmitRef\.current\?\.\(\)/);
  assert.match(timer, /const deadline = Date\.now\(\) \+ initial \* 1000/);
  assert.match(timer, /const next = remainingSeconds\(deadline\)/);
  assert.equal(/setInterval\(\(\) => \{[\s\S]*?handleAutoSubmit\(\)/.test(timer), false, 'لا استدعاء للتسليم داخل مُحدِّث الحالة');
  assert.match(hook, /useExamTimer\(\{/);

  const coordinator = read('src/components/Exam.jsx');
  assert.match(coordinator, /exam\.loading \|\| exam\.stage === 'loading'/);
});

test('شاشة الحل تعلن التقدّم وحالة الخيارات والتحديد', () => {
  const running = read('src/features/exam/ExamRunning.jsx');
  assert.match(running, /role="progressbar"/);
  assert.match(running, /aria-label="التقدم في الأسئلة"/);
  assert.match(running, /aria-valuenow=\{questionProgress\}/);
  assert.match(running, /aria-pressed=\{isSelected\}/);
  assert.match(running, /aria-pressed=\{Boolean\(flagged\[currentQ\]\)\}/);
  assert.match(running, /role="alert"/);
  assert.match(running, /\{!allReady && \(/, 'شارات الدفعات تظهر أثناء التوليد فقط');

  const setup = read('src/features/exam/ExamSetup.jsx');
  assert.match(setup, /role="group" aria-labelledby="exam-size-label"/);
  assert.match(setup, /aria-pressed=\{active\}/);
  assert.match(setup, /aria-pressed=\{selectedProf === null\}/);
  assert.match(setup, /aria-pressed=\{selectedProf\?\.id === prof\.id\}/);
});
