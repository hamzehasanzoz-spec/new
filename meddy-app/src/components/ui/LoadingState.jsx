import React from 'react';

/**
 * LoadingState — حالة انتظار واحدة لكل التطبيق.
 *
 * قبل هذا المكوّن كان كل مكان يرسم دوّاراً ونصاً خاصاً به: نسخة للجوال وأخرى
 * للحاسب في App.jsx، ونسخة ثالثة داخل Suspense الاستعادة، ونصوص متضاربة
 * (جاري / جارٍ). النتيجة أن قارئ الشاشة لا يعرف أن هناك انتظاراً أصلاً، لأن
 * الدوّار بلا نص بديل ولا منطقة حالة حيّة.
 *
 * القاعدة هنا: role="status" + aria-live="polite" يُعلنان الانتظار مرة واحدة،
 * والنص العربي موحّد بصيغة «جارٍ …»، والدوّار مخفي عن قارئ الشاشة لأنه زينة.
 */
export default function LoadingState({
  label = 'جارٍ التحميل...',
  hint,
  full = false,
  minHeight,
  className = '',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-loading-state=""
      className={`flex flex-col items-center justify-center gap-4 ${
        full ? 'min-h-screen bg-surface' : 'p-8'
      } ${className}`}
      style={minHeight ? { minHeight } : undefined}
    >
      <div
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-brand/30 border-t-brand"
      />
      <p className="text-sm text-content-muted">{label}</p>
      {hint ? <p className="-mt-2 text-xs text-content-subtle">{hint}</p> : null}
    </div>
  );
}
