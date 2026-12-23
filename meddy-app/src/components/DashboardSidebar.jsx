import React from 'react';
import { Heart, Sparkles, Zap, Activity, Clock, AlertCircle, Gem } from 'lucide-react';

/* ── شريط الحالة: المستوى وXP والقلوب والجواهر + روابط سريعة ───────────────── */
export default function DashboardSidebar({ progress, level, maxHearts, heartTimer, switchTab }) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-surface-card px-4 py-2.5 sm:flex sm:flex-wrap sm:gap-x-5">
        <span className="inline-flex items-center gap-1 rounded-md border border-brand/20 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand-ink">
          <Sparkles size={12} aria-hidden="true" /> المستوى {level}
        </span>
        <StatusItem icon={Zap} tone="text-brand" value={progress.xp} label="XP" />
        <StatusItem
          icon={Heart}
          tone="text-danger"
          value={`${progress.hearts}/${maxHearts}`}
          label="قلوب"
          hint={heartTimer != null ? `بعد ${Math.ceil(heartTimer / 60)} د` : null}
        />
        <StatusItem icon={Gem} tone="text-accent" value={progress.gems || 0} label="جوهرة" />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'insights', label: 'رؤى التعلّم', icon: Activity },
          { id: 'exam', label: 'محاكاة الامتحان', icon: Clock },
          { id: 'bank', label: 'بنك الأخطاء', icon: AlertCircle },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => switchTab?.(id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-3 py-1.5 text-xs font-semibold text-content-muted transition-colors hover:border-brand/30 hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <Icon size={14} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function StatusItem({ icon: Icon, label, value, hint, tone = 'text-content' }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon size={14} className={tone} aria-hidden="true" />
      <span className="nums text-sm font-bold text-content">{value}</span>
      <span className="text-[11px] text-content-muted">{label}</span>
      {hint && <span className="nums text-[10px] text-content-subtle">· {hint}</span>}
    </div>
  );
}
