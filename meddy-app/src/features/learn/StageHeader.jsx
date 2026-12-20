import React from 'react';
import {
  ArrowRight, Check, Bookmark, Download, Loader2,
} from 'lucide-react';
import { Badge, ProgressBar } from '../../components/ui/Page';
import { TYPE_LABELS } from '../../content/curriculum';

/** رأس المرحلة: الرجوع، بنك الأخطاء، أيقونة المادة، التقدم، وحزمة بلا إنترنت. */
export default function StageHeader({
  subject, st, sys, Icon, content, pack, packBusy, togglePack,
  onBack, onOpenMistakes, mistakesCount,
}) {
  return (
    <>
      {/* شريط رجوع + أدوات */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-content-muted transition-colors hover:bg-surface-soft hover:text-brand"
        >
          <ArrowRight size={14} /> كل المراحل
        </button>

        <button
          type="button"
          onClick={onOpenMistakes}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
        >
          <Bookmark size={13} /> الأخطاء
          <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">{mistakesCount}</span>
        </button>
      </div>

      {/* رأس المرحلة */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-card p-5">
        <div
          className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full opacity-20 blur-3xl"
          style={{ background: sys.color }}
        />
        <div className="relative flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}
          >
            <Icon size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-content sm:text-xl">{subject.ar}</h1>
              <Badge>{TYPE_LABELS[subject.type]}</Badge>
              {st.allPassed && (
                <Badge tone="success">
                  <Check size={11} /> مكتملة
                </Badge>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <ProgressBar value={st.pct} className="flex-1" />
              <span className="nums text-[11px] text-content-muted">
                {st.passed}/{st.total || 0}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-content-muted">
              <span className="nums">{st.total}</span> جلسة · <span className="nums">{st.questions}</span> سؤال · النجاح 60%
            </p>

            {content.status === 'ready' && (
              <button
                type="button"
                onClick={togglePack}
                disabled={packBusy}
                title={pack ? 'إزالة الحزمة من الجهاز' : 'احفظ أسئلة المادة للعمل بلا إنترنت'}
                className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  pack
                    ? 'border-accent/30 bg-accent/10 text-accent-ink'
                    : 'border-border bg-surface-soft text-content-muted hover:border-brand/40 hover:text-brand-ink'
                }`}
              >
                {packBusy ? <Loader2 size={12} className="animate-spin" />
                  : pack ? <Check size={12} /> : <Download size={12} />}
                {pack ? 'متاح بلا إنترنت' : 'تحميل للعمل بلا إنترنت'}
                {pack && <span className="nums text-[10px] opacity-80">· {pack.count} سؤال</span>}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
