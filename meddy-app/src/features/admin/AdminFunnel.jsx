import React, { useMemo, useState } from 'react';
import {
  Activity, Filter, Flame, RefreshCw, Target, Timer,
} from 'lucide-react';
import { SectionHeader, Panel, Badge, ProgressBar } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { SkeletonList } from '../../components/ui/Skeleton';
import useFunnelData from './useFunnelData';
import {
  FUNNEL_PERIODS, TTFQ_TARGET_SECONDS, D1_TARGET_PCT, D7_TARGET_PCT,
  formatPct, summarizeFunnel,
} from './funnel';

function periodLabel(days) {
  return days <= 10 ? `آخر ${days} أيام` : `آخر ${days} يوماً`;
}

function GoalCard({ icon: Icon, label, value, target, met }) {
  const tone = met == null ? 'neutral' : met ? 'success' : 'warn';
  const badge = met == null ? 'لا بيانات كافية' : met ? 'يحقق الهدف' : 'يحتاج تحسيناً';
  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-content-muted">
          <Icon size={15} className="shrink-0 text-brand" aria-hidden="true" /> {label}
        </span>
        <Badge tone={tone}>{badge}</Badge>
      </div>
      <div className="nums mt-2 text-2xl font-bold text-content">{value}</div>
      <p className="mt-1 text-[11px] leading-relaxed text-content-muted">{target}</p>
    </Panel>
  );
}

/**
 * قمع المنتج — لوحة أهداف ومراحل من أحداث القياس المجهولة.
 * القراءة إدارية فقط عبر RLS (supabase-funnel.sql)؛ المنهجية موضحة أسفل اللوحة.
 */
export default function AdminFunnel() {
  const [period, setPeriod] = useState(30);
  const funnel = useFunnelData(period);
  const summary = useMemo(() => summarizeFunnel(funnel.rows), [funnel.rows]);
  const { ttfq, d1, d7 } = summary.goals;

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Filter}
        title="قمع المنتج"
        description="مسار الزائر من أول زيارة إلى أول نجاح، وإشارات مساندة من أحداث مجهولة بلا بيانات شخصية."
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="فترة القياس"
          className="flex items-center gap-1 rounded-xl border border-border bg-surface-card p-1"
        >
          {FUNNEL_PERIODS.map((days) => {
            const active = period === days;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => setPeriod(days)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                  active ? 'bg-brand/10 text-brand' : 'text-content-muted hover:bg-surface-soft hover:text-content'
                }`}
              >
                {periodLabel(days)}
              </button>
            );
          })}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={funnel.reload}
          loading={funnel.loading && funnel.loaded}
          aria-label="تحديث بيانات القمع"
        >
          <RefreshCw size={14} aria-hidden="true" /> تحديث
        </Button>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {funnel.loading && funnel.loaded ? 'جارٍ تحديث بيانات القمع...' : ''}
      </span>

      {funnel.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
        >
          <span>{funnel.error}</span>
          <Button variant="outline" size="sm" onClick={funnel.reload}>
            <RefreshCw size={13} aria-hidden="true" /> إعادة المحاولة
          </Button>
        </div>
      )}

      {funnel.loading && !funnel.loaded ? (
        <SkeletonList count={3} label="جارٍ تحميل قمع المنتج..." />
      ) : !funnel.error && funnel.loaded && summary.totals.events === 0 ? (
        <Panel className="p-8 text-center">
          <p className="text-sm font-semibold text-content">لا توجد أحداث قياس في هذه الفترة بعد.</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-content-muted">
            ستظهر مراحل القمع بعد أن يبدأ الزوار باستخدام التطبيق مع تفعيل القياس.
            البيانات مجهولة بالكامل ولا تتضمن أي معرّفات شخصية.
          </p>
        </Panel>
      ) : !funnel.error && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <GoalCard
              icon={Timer}
              label="زمن أول سؤال (TTFQ)"
              value={ttfq.value == null ? '—' : `${ttfq.value} ث`}
              target={`الهدف: أقل من ${TTFQ_TARGET_SECONDS} ثانية · ${ttfq.samples} جلسة قابلة للقياس`}
              met={ttfq.met}
            />
            <GoalCard
              icon={Flame}
              label="العودة بعد يوم (D1 تقديري)"
              value={formatPct(d1.value)}
              target={`الهدف: ${D1_TARGET_PCT}% فأكثر · ${d1.count} من ${d1.sessions} جلسة بسلسلة ≥ 2`}
              met={d1.met}
            />
            <GoalCard
              icon={Target}
              label="الاستمرار لأسبوع (D7 تقديري)"
              value={formatPct(d7.value)}
              target={`الهدف: ${D7_TARGET_PCT}% فأكثر · ${d7.count} من ${d7.sessions} جلسة بسلسلة ≥ 7`}
              met={d7.met}
            />
          </div>

          <section className="space-y-3" aria-label="مراحل القمع">
            <h2 className="text-base font-bold text-content">مراحل القمع</h2>
            <Panel className="p-4 sm:p-5">
              <ol className="space-y-4">
                {summary.stages.map((stage, index) => (
                  <li key={stage.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="nums flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[11px] font-bold text-brand">
                          {index + 1}
                        </span>
                        <span className="text-sm font-semibold text-content">{stage.label}</span>
                        <span className="text-[11px] text-content-muted">{stage.hint}</span>
                      </div>
                      <div className="flex shrink-0 items-baseline gap-2">
                        <span className="nums text-lg font-bold text-content">{stage.count}</span>
                        <span className="nums text-[11px] text-content-muted">
                          {index === 0 ? 'جلسة' : `${formatPct(stage.ofVisit)} من الزوار`}
                        </span>
                      </div>
                    </div>
                    <ProgressBar value={stage.ofVisit || 0} className="mt-2" />
                    {index > 0 && (
                      <p className="nums mt-1 text-[11px] text-content-muted">
                        التحويل من «{summary.stages[index - 1].label}»: {formatPct(stage.ofPrev)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </Panel>
          </section>

          <section className="space-y-3" aria-label="إشارات مساندة">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-content">
                <Activity size={17} className="shrink-0 text-brand" aria-hidden="true" /> إشارات مساندة
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-content-muted">
                جلسات فريدة لكل حدث أساسي خلال الفترة (بلا بيانات شخصية).
              </p>
            </div>
            <Panel className="p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {summary.signals.map((signal) => (
                  <div
                    key={signal.id}
                    className="rounded-lg border border-border bg-surface-soft/40 px-3 py-2.5"
                  >
                    <div className="text-[11px] font-medium text-content-muted">{signal.label}</div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="nums text-xl font-bold text-content">{signal.value}</span>
                      <span className="text-[11px] text-content-muted">{signal.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </section>

          <p className="text-[11px] leading-relaxed text-content-muted">
            المنهجية: تُجمع الأحداث حسب جلسة المتصفح (sessionStorage) بلا كوكيز ولا معرّفات دائمة،
            لذلك مؤشرا العودة تقديريان من قيمة السلسلة (streak ≥ 2 و≥ 7).
            تُحسب المراحل للجلسات التي بدأت من صفحة الترحيب خلال {periodLabel(period)}
            {funnel.truncated ? ' وبحد أقصى أحدث 5000 صف قياس' : ''}.
          </p>
        </>
      )}
    </div>
  );
}
