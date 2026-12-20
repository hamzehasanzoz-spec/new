import React from 'react';
import { BookOpen, Play, ArrowLeft } from 'lucide-react';
import { Panel, ProgressBar } from './ui/Page';
import Button from './ui/Button';

/* ── البطاقة المسيطرة: التالي في مسارك ─────────────────────────────────────── */
export default function DashboardHero({ nextUp, onContinue }) {
  return (
    <Panel className="relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-ink">
            <BookOpen size={13} /> التالي في مسارك
          </div>
          {nextUp ? (
            <>
              <h2 className="mt-2 text-2xl font-bold text-content sm:text-3xl">{nextUp.subject.ar}</h2>
              <p className="mt-1 text-sm text-content-muted">
                {nextUp.label} · {nextUp.session?.title || 'الجلسة الأولى'}
              </p>
              <div className="mt-4 flex max-w-md items-center gap-3">
                <ProgressBar value={nextUp.st.pct} className="flex-1" />
                <span className="nums shrink-0 text-xs font-semibold text-content-muted">
                  {nextUp.st.passed}/{nextUp.st.total} جلسة
                </span>
              </div>
            </>
          ) : (
            <>
              <h2 className="mt-2 text-2xl font-bold text-content sm:text-3xl">ابدأ مسارك الدراسي</h2>
              <p className="mt-1 text-sm text-content-muted">اختر مادتك الأولى وابدأ جلستك الأولى.</p>
            </>
          )}
        </div>
        <div className="shrink-0">
          <Button variant="primary" onClick={onContinue}>
            {nextUp ? <Play size={15} /> : <ArrowLeft size={15} />}
            {nextUp ? 'متابعة التعلّم' : 'فتح مسار التعلّم'}
          </Button>
        </div>
      </div>
    </Panel>
  );
}
