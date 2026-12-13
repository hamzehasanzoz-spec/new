// leaveGuard.js — تحذير المتصفح قبل إغلاق أو تحديث الصفحة أثناء عمل جارٍ.
//
// أثناء جلسة أسئلة أو امتحان قد تضيع الإجابات بتحديث عابر. المتصفح لا يعرض
// الرسالة إلا بعد تفاعل المستخدم، لذا نربط الحارس فقط عندما يوجد عمل مفتوح.
export function shouldWarnBeforeLeaving(activeWork) {
  return !!activeWork;
}

/**
 * يربط مستمع beforeunload على target (عادة window) ويعيد دالة الفصل.
 * isActive دالة تُقرأ عند الحدث كي تعكس أحدث حالة دون إعادة ربط.
 */
export function bindLeaveGuard(target, isActive) {
  if (!target?.addEventListener) return () => {};
  const handler = (event) => {
    let active = false;
    try { active = !!isActive?.(); } catch {}
    if (!active) return;
    try {
      event.preventDefault();
      event.returnValue = '';
    } catch {}
    return '';
  };
  target.addEventListener('beforeunload', handler);
  return () => {
    try { target.removeEventListener('beforeunload', handler); } catch {}
  };
}
