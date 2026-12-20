import { scoreExam } from './examUtils.js';

/** تقسيم خطة الدفعات إلى حالة بداية: الأولى قيد التوليد والباقي منتظرة. */
export function buildInitialBatches(plan) {
  return plan.map((size, i) => ({
    size,
    status: i === 0 ? 'loading' : 'pending',
  }));
}

/** قائمة الأسئلة الخاطئة بصيغة موحّدة للحفظ والمراجعة. */
export function buildWrongList(questions, answers) {
  return questions
    .map((q, i) => ({ q, i, userAns: answers[i] }))
    .filter(({ q, i }) => answers[i] !== q.correct)
    .map(({ q, i, userAns }) => ({
      question: q.q,
      options: q.options || [],
      correctIndex: q.correct,
      userAnswerIndex: userAns,
      explanation: q.explanation || '',
    }));
}

/** حساب نتيجة المحاكاة: الدرجة والنسبة والزمن وعدد المُجاب والمُحدَّد. */
export function computeExamMetrics({
  questions, answers, flagged, totalTime, timeLeft,
}) {
  const score = scoreExam(questions, answers);
  const total = questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const timeUsed = Math.max(0, totalTime - timeLeft);
  const answered = answers.filter((a) => a !== -1).length;
  const flaggedCount = flagged.filter(Boolean).length;
  return {
    score,
    total,
    percentage,
    timeUsed,
    answered,
    flagged: flaggedCount,
    minutes: Math.round(timeUsed / 60),
    passed: percentage >= 60,
  };
}
