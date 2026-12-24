// followUps.js — اقتراحات متابعة محلية بعد رد المدرّب، بلا أي طلب ذكاء إضافي.
// تُختار بحسب وجود مصادر من ملفات الطالب أم إجابة عامة.

const FILE_FOLLOW_UPS = [
  'لخّص لي أهم النقاط من الملف',
  'أعطني سؤالاً من نفس الملف',
  'اشرح لي أصعب نقطة ببساطة',
];

const GENERAL_FOLLOW_UPS = [
  'بسّط لي الشرح أكثر',
  'أعطني مثالاً سريرياً',
  'اختبرني بسؤال قصير',
];

/** يقترح أسئلة متابعة لآخر رسالة مساعد فقط، وإلا يعيد قائمة فارغة. */
export function buildFollowUps(message) {
  if (!message || message.role !== 'assistant') return [];
  if (typeof message.content !== 'string' || !message.content.trim()) return [];
  const hasSources = Array.isArray(message.sources) && message.sources.length > 0;
  return hasSources ? FILE_FOLLOW_UPS : GENERAL_FOLLOW_UPS;
}
