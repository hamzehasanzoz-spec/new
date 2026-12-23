import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart2, CalendarDays, Flame, Play, RotateCcw, Target, TrendingUp,
} from 'lucide-react';
import { Page, PageHeader, Panel, Badge, ProgressBar } from '../../components/ui/Page';
import EmptyState from '../../components/ui/EmptyState';
import { getProgress } from '../learn/progress';
import { getReviewCards } from '../learn/srs';
import { getExamHistory } from '../learn/examHistory';
import {
  buildActivityHeatmap, buildWeeklyTrend, buildReviewQueue, buildSubjectPerformance,
} from '../learn/insights';
import { getFacultyTracks } from '../../content/curriculum';
import { facultySlugToKey } from '../../content';

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const HEAT_LEVELS = [
  'bg-surface-soft border border-border/50',
  'bg-brand/20',
  'bg-brand/40',
  'bg-brand/70',
  'bg-brand',
];

/** يعرض مفتاح اليوم YYYY-MM-DD بصيغة يوم/شهر قصيرة. */
function shortDate(ms) {
  const d = new Date(ms);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

function dayLabel(dateMs, index) {
  if (index === 0) return 'اليوم';
  if (index === 1) return 'غداً';
  return WEEKDAYS[new Date(dateMs).getDay()];
}

/**
 * رؤى التعلّم — ما يقوله تقدّمك المحلي: خريطة النشاط، اتجاه الأسابيع،
 * توقّع المراجعة، والمواد الأضعف. كل الأرقام محسوبة من تخزين الجهاز فقط.
 */
export default function Insights({ profile, switchTab }) {
  const [progress, setProgress] = useState(() => getProgress());
  const [cards, setCards] = useState(() => getReviewCards());
  const [exams, setExams] = useState(() => getExamHistory());
  const [now] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => {
      setProgress(getProgress());
      setCards(getReviewCards());
      setExams(getExamHistory());
    };
    window.addEventListener('meddy-progress-change', refresh);
    window.addEventListener('meddy-srs-change', refresh);
    window.addEventListener('meddy-exam-change', refresh);
    return () => {
      window.removeEventListener('meddy-progress-change', refresh);
      window.removeEventListener('meddy-srs-change', refresh);
      window.removeEventListener('meddy-exam-change', refresh);
    };
  }, []);

  const faculty = facultySlugToKey(profile?.faculty_slug);

  const subjectNames = useMemo(() => {
    const map = new Map();
    getFacultyTracks(faculty).forEach((tr) => tr.units.forEach((u) => (u.subjects || []).forEach((s) => {
      if (!map.has(s.id)) map.set(s.id, s.ar);
    })));
    return map;
  }, [faculty]);

  const heatmap = useMemo(
    () => buildActivityHeatmap(progress.attempts, { now, weeks: 12 }),
    [progress.attempts, now],
  );
  const trend = useMemo(
    () => buildWeeklyTrend({
      attempts: progress.attempts,
      completed: progress.completed,
      challenges: progress.challenges,
    }, { now, weeks: 8 }),
    [progress.attempts, progress.completed, progress.challenges, now],
  );
  const queue = useMemo(() => buildReviewQueue(cards, { now, days: 7 }), [cards, now]);
  const subjects = useMemo(
    () => buildSubjectPerformance(progress.attempts)
      .slice(0, 5)
      .map((row) => ({ ...row, name: subjectNames.get(row.subjectId) || row.subjectId })),
    [progress.attempts, subjectNames],
  );

  const maxDue = Math.max(1, ...queue.days.map((d) => d.due));
  const lastExam = exams.length ? exams[exams.length - 1] : null;
  const hasInsightData = progress.attempts.length > 0 || cards.length > 0 || exams.length > 0;

  return (
    <Page>
      <PageHeader
        icon={Activity}
        title="رؤى التعلّم"
        description="ملخص أدائك ومواعيد مراجعتك."
      />

      {!hasInsightData ? (
        <EmptyState
          variant="compact"
          icon={Activity}
          title="لا توجد رؤى بعد"
          description="أكمل أول جلسة لتظهر هنا اتجاهاتك وتوقعات مراجعتك."
          actionLabel="تدرّب الآن"
          onAction={() => switchTab?.('practice')}
          className="mx-auto mt-2 w-full max-w-md"
          imageSize={48}
        />
      ) : (
        <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand"><Flame size={12} /> {heatmap.activeDays} يوماً نشطاً</Badge>
        <Badge tone="neutral"><CalendarDays size={12} /> {heatmap.total} جلسة في 12 أسبوعاً</Badge>
        <Badge tone={queue.overdue > 0 ? 'warn' : 'success'}>
          <RotateCcw size={12} /> {queue.overdue > 0 ? `${queue.overdue} بطاقة متأخرة` : 'لا بطاقات متأخرة'}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ── خريطة النشاط ─────────────────────────────────────────────────── */}
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-content">
              <CalendarDays size={17} className="text-brand" aria-hidden="true" /> خريطة النشاط
            </h2>
            <span className="text-[11px] text-content-subtle">آخر 12 أسبوعاً</span>
          </div>

          {heatmap.total === 0 ? (
            <p className="mt-3 text-sm text-content-muted">
              ستظهر خريطتك هنا بعد أول جلسة. كل يوم تدرس فيه يُضيء مربعاً واحداً.
            </p>
          ) : (
            <>
              <div className="mt-4 overflow-x-auto pb-1">
                <div
                  dir="ltr"
                  role="img"
                  aria-label={`خريطة النشاط: ${heatmap.activeDays} يوماً نشطاً و${heatmap.total} جلسة خلال آخر 12 أسبوعاً`}
                  className="grid w-max"
                  style={{
                    gridTemplateRows: 'repeat(7, 0.75rem)',
                    gridAutoFlow: 'column',
                    gridAutoColumns: '0.75rem',
                    gap: '3px',
                  }}
                >
                  {heatmap.cells.map((cell) => (
                    <span
                      key={cell.key}
                      aria-hidden="true"
                      className={`h-3 w-3 rounded-[3px] ${
                        cell.future ? 'bg-transparent' : HEAT_LEVELS[cell.level]
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-content-subtle">
                <span>كل عمود أسبوع · الأقدم يميناً</span>
                <span className="inline-flex items-center gap-1">
                  أقل
                  {HEAT_LEVELS.map((cls, i) => (
                    <span key={i} aria-hidden="true" className={`h-2.5 w-2.5 rounded-[2px] ${cls}`} />
                  ))}
                  أكثر
                </span>
              </div>
            </>
          )}
        </Panel>

        {/* ── اتجاه الأسابيع ───────────────────────────────────────────────── */}
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-content">
              <BarChart2 size={17} className="text-brand" aria-hidden="true" /> اتجاه آخر 8 أسابيع
            </h2>
            <span className="text-[11px] text-content-subtle">الدقة وXP</span>
          </div>
          <ol className="mt-4 space-y-3" aria-label="اتجاه الأداء الأسبوعي">
            {trend.map((row, i) => (
              <li key={row.key} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-xs">
                <span className="w-14 shrink-0 text-content-muted">
                  {i === trend.length - 1 ? 'هذا الأسبوع' : shortDate(row.start)}
                </span>
                <span className="min-w-0">
                  <ProgressBar value={row.accuracy ?? 0} tone={row.accuracy !== null && row.accuracy < 60 ? 'bg-danger' : 'bg-brand-gradient'} />
                  <span className="mt-1 block text-[10px] text-content-subtle">
                    <span className="nums">{row.sessions}</span> جلسة
                    {' · '}
                    <span className="nums">{row.xp}</span> XP
                  </span>
                </span>
                <span className="nums w-11 shrink-0 text-left font-semibold text-content">
                  {row.accuracy !== null ? `${row.accuracy}%` : '—'}
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        {/* ── توقّع المراجعة ───────────────────────────────────────────────── */}
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-content">
              <RotateCcw size={17} className="text-brand" aria-hidden="true" /> توقّع المراجعة
            </h2>
            <span className="text-[11px] text-content-subtle">7 أيام قادمة</span>
          </div>

          {queue.total === 0 ? (
            <p className="mt-3 text-sm text-content-muted">
              لا بطاقات مراجعة بعد. كل سؤال تخطئ فيه يدخل جدول التذكّر المتباعد تلقائياً.
            </p>
          ) : (
            <>
              <ol className="mt-5 flex h-28 items-end gap-1.5" aria-label="الأسئلة المستحقة خلال الأيام السبعة القادمة">
                {queue.days.map((day, i) => {
                  const label = dayLabel(day.date, i);
                  const height = day.due ? Math.max(8, Math.round((day.due / maxDue) * 72)) : 3;
                  return (
                    <li
                      key={day.key}
                      aria-label={`${label}: ${day.due} سؤال`}
                      className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
                    >
                      <span className="nums text-[10px] font-bold text-content" aria-hidden="true">
                        {day.due || ''}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-full max-w-[26px] rounded-t-md ${day.due ? 'bg-brand' : 'bg-surface-soft'}`}
                        style={{ height: `${height}px` }}
                      />
                      <span className="w-full truncate text-center text-[10px] text-content-subtle" aria-hidden="true">
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="neutral">جديدة <span className="nums">{queue.maturity.fresh}</span></Badge>
                <Badge tone="brand">قيد التعلّم <span className="nums">{queue.maturity.learning}</span></Badge>
                <Badge tone="success">راسخة <span className="nums">{queue.maturity.mature}</span></Badge>
              </div>
              <p className="mt-3 text-[11px] text-content-subtle">
                مجموع البطاقات <span className="nums">{queue.total}</span>
                {' · '}المستحق اليوم <span className="nums">{queue.dueToday}</span>
                {queue.nextDue !== null && (
                  <>
                    {' · '}القادمة بعد{' '}
                    <span className="nums">
                      {Math.max(1, Math.round((queue.nextDue - now) / 3600000))} ساعة
                    </span>
                  </>
                )}
              </p>
            </>
          )}
        </Panel>

        {/* ── المواد الأضعف ────────────────────────────────────────────────── */}
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-content">
              <Target size={17} className="text-warn" aria-hidden="true" /> المواد الأضعف
            </h2>
            <span className="text-[11px] text-content-subtle">حسب متوسط جلساتك</span>
          </div>

          {subjects.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="لا توجد بيانات كافية بعد"
              description="أكمل جلسة واحدة على الأقل لتظهر هنا المواد التي تحتاج تركيزاً."
              actionLabel="تدرّب الآن"
              onAction={() => switchTab?.('practice')}
              className="mx-auto mt-3 max-w-md"
              imageSize={44}
            />
          ) : (
            <ul className="mt-4 space-y-3">
              {subjects.map((row) => (
                <li key={row.subjectId} className="rounded-lg border border-border/70 bg-surface-soft/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-semibold text-content">{row.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {row.trend !== 0 && (
                        <span className={`nums text-[11px] font-bold ${row.trend > 0 ? 'text-success-ink' : 'text-danger-ink'}`}>
                          {row.trend > 0 ? `+${row.trend}` : `−${Math.abs(row.trend)}`}
                        </span>
                      )}
                      <span className={`nums text-sm font-bold ${row.accuracy < 60 ? 'text-danger-ink' : row.accuracy < 80 ? 'text-warn-ink' : 'text-success-ink'}`}>
                        {row.accuracy}%
                      </span>
                    </span>
                  </div>
                  <ProgressBar
                    value={row.accuracy}
                    className="mt-2"
                    tone={row.accuracy < 60 ? 'bg-danger' : row.accuracy < 80 ? 'bg-warn' : 'bg-brand-gradient'}
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-content-subtle">
                    <span><span className="nums">{row.count}</span> جلسة · آخرها <span className="nums">{row.lastDay}</span></span>
                    <button
                      type="button"
                      onClick={() => switchTab?.('practice')}
                      className="inline-flex items-center gap-1 rounded font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                    >
                      <Play size={11} aria-hidden="true" /> تدرّب
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {lastExam && (
        <p className="text-center text-[11px] text-content-subtle">
          آخر محاكاة امتحان: <span className="nums">{lastExam.percentage}%</span>
          {lastExam.subject ? ` · ${lastExam.subject}` : ''}
          {' · '}
          <button
            type="button"
            onClick={() => switchTab?.('exam')}
            className="font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded"
          >
            افتح مركز الامتحان
          </button>
        </p>
      )}
        </>
      )}
    </Page>
  );
}
