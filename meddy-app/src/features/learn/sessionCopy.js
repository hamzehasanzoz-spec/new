// sessionCopy.js — نصوص جلسة السؤال (أنقيّة وقابلة للاختبار).

export const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];

/** حرف الخيار حسب ترتيبه (أ، ب، ج، د...) */
export function optionLetter(index) {
  return OPTION_LETTERS[index] || String(index + 1);
}

/** «لماذا هذه الجلسة؟» — سطر واحد يوضّح الهدف والنجاح المطلوب. */
export function sessionPurpose(mode, { passScore = 60, size = 0 } = {}) {
  const count = size ? `${size} ` : '';
  switch (mode) {
    case 'review':
      return 'مراجعة ذكية: أسئلة حان موعد مراجعتها حسب جدول التذكّر — بلا قلوب.';
    case 'retry':
      return 'مراجعة أخطاء: نفس الأسئلة التي أخطأت فيها لتثبيتها.';
    case 'challenge':
      return `تحدي المادة: ${count}سؤالاً والنجاح ${passScore}%.`;
    case 'daily':
      return 'التحدي اليومي: أسئلة مختلطة، مرة واحدة يومياً، بلا قلوب.';
    case 'free':
      return 'تدريب حر: بدون قلوب وبدون XP — للتجربة فقط.';
    default:
      return `جلسة من مسارك: ${count}أسئلة والنجاح ${passScore}%${passScore === 60 ? ' · قلب لكل خطأ' : ''}.`;
  }
}

/** نص خيار اختاره الطالب — يُستخدم في مراجعة الأخطاء. */
export function answerLabel(question, picked) {
  if (picked === null || picked === undefined) return '—';
  if (question.type === 'tf') {
    const idx = typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer;
    return picked === idx ? 'صح' : 'خطأ';
  }
  if (question.type === 'mcq' || question.type === 'term') return question.options?.[picked] ?? '—';
  return 'مطابقة';
}

/** الإجابة الصحيحة النصية لأي نوع سؤال. */
export function correctLabel(question) {
  if (question.type === 'tf') {
    const idx = typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer;
    return idx === 0 ? 'صح' : 'خطأ';
  }
  if (question.type === 'mcq' || question.type === 'term') return question.options?.[question.answer] ?? '—';
  if (question.type === 'matching') return question.pairs?.map((p) => `${p.left} → ${p.right}`).join(' · ');
  return '—';
}
