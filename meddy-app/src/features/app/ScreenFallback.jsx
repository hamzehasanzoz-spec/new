import React from 'react';

/** هيكل تحميل موحّد للشاشات المؤجّلة (lazy).
 *  يُعلن الانتظار لقارئ الشاشة عبر منطقة حالة، والهيكل نفسه زينة بصرية. */
export default function ScreenFallback({ label = 'جارٍ تحميل الصفحة...' }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto w-full max-w-[760px] px-4 py-10">
      <p className="sr-only">{label}</p>
      <div className="mb-6 h-7 w-40 animate-pulse rounded-lg bg-surface-soft" aria-hidden="true" />
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface-card p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 animate-pulse rounded-full bg-surface-soft" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-full animate-pulse rounded bg-surface-soft" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-surface-soft" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
