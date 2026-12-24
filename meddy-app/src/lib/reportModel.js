// reportModel.js — تجهيز بلاغ إجابة المدرّب: مقتطفات مختصرة فقط بلا أي بيانات شخصية.
// القصّ هنا يطابق قيود جدول answer_reports (500 / 1000 / 500 حرفاً).

export const MAX_REPORT_QUESTION = 500;
export const MAX_REPORT_ANSWER = 1000;
export const MAX_REPORT_NOTE = 500;

/** يضغط المسافات ويقصّ النص مع علامة حذف ضمن الحد. */
export function clipReportText(value, max) {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  if (!Number.isFinite(max) || max <= 0) return '';
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1))}…`;
}

/** يبني صف البلاغ المتوقّع في جدول answer_reports أو يرمي خطأً عربياً واضحاً. */
export function buildReportRow({ userId, conversationId, question, answer, note }) {
  const cleanUser = typeof userId === 'string' ? userId.trim() : '';
  if (!cleanUser) throw new Error('سجّل الدخول أولاً لإرسال البلاغ.');
  const cleanAnswer = clipReportText(answer, MAX_REPORT_ANSWER);
  if (!cleanAnswer) throw new Error('لا توجد إجابة قابلة للإبلاغ.');
  return {
    user_id: cleanUser,
    conversation_id: conversationId || null,
    question_excerpt: clipReportText(question, MAX_REPORT_QUESTION),
    answer_excerpt: cleanAnswer,
    note: clipReportText(note, MAX_REPORT_NOTE),
  };
}
