// ثوابت ومساعدات شاشة الامتحان النقية (بلا React) لتسهيل الاختبار وإعادة الاستخدام.

export const EXAM_PRESETS = [
  { label: 'قصير', sub: '30 سؤال - 45 د', numQuestions: 30, minutes: 45 },
  { label: 'متوسط', sub: '50 سؤال - 75 د', numQuestions: 50, minutes: 75 },
  { label: 'كامل', sub: '100 سؤال - 150 د', numQuestions: 100, minutes: 150 },
];

export const BATCH_SIZE = 10;

/** تقسيم العدد الكلي إلى دفعات توليد (كل دفعة ≤ 10 أسئلة). */
export function buildBatchPlan(total) {
  const plan = [];
  let remaining = total;
  while (remaining > 0) {
    plan.push(Math.min(BATCH_SIZE, remaining));
    remaining -= BATCH_SIZE;
  }
  return plan;
}

/** تاريخ مختصر (يوم/شهر) لعناصر سجل المحاكاة. */
export function formatExamDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

/** تقرير المواد والزمن من سجل المحاكاة: متوسط النتيجة والوقت لكل مادة. */
export function buildSubjectReport(history) {
  const map = new Map();
  for (const exam of history) {
    const name = exam.subject || 'عام';
    const cur = map.get(name) || { subject: name, count: 0, pctSum: 0, timeSum: 0 };
    cur.count += 1;
    cur.pctSum += exam.percentage;
    cur.timeSum += exam.timeUsed;
    map.set(name, cur);
  }
  return [...map.values()]
    .map((row) => ({
      subject: row.subject,
      count: row.count,
      average: Math.round(row.pctSum / row.count),
      minutes: Math.max(1, Math.round(row.timeSum / row.count / 60)),
    }))
    .sort((a, b) => b.count - a.count || a.average - b.average)
    .slice(0, 4);
}

/** حساب عدد الإجابات الصحيحة من قائمة الأسئلة والإجابات المختارة. */
export function scoreExam(questions, answers) {
  return questions.reduce((acc, q, i) => acc + (answers[i] === q.correct ? 1 : 0), 0);
}

/** تحويل أخطاء المحاكاة المحفوظة إلى أسئلة قابلة لإعادة المحاولة. */
export function buildRetryQuestions(wrong) {
  return (wrong || []).map((w) => ({
    q: w.question,
    options: w.options || [],
    correct: w.correctIndex,
    explanation: w.explanation || '',
  }));
}
