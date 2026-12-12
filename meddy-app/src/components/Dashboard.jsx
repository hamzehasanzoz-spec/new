import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame, Heart, Sparkles, Trophy, BookOpen, ArrowLeft, Play,
  FolderOpen, MessageSquare, AlertCircle, Gem, TrendingUp, Library,
  RotateCcw, Target, Check, Pencil, X,
} from 'lucide-react';
import { Page, PageHeader, Panel, ProgressBar, Badge } from './ui/Page';
import Button from './ui/Button';
import { toast } from '../lib/toast';
import EmptyState from './ui/EmptyState';
import ProgressRing from './ui/ProgressRing';
import DailyPlan from './DailyPlan';
import ReminderBanner from './ReminderBanner';
import ExamCountdown from './ExamCountdown';
import WeeklyPlan from './WeeklyPlan';
import Disclosure from './ui/Disclosure';
import { getDashboardStats } from '../lib/dashboardStats';
import StreakCard from './StreakCard';
import { facultySlugToKey } from '../content';
import {
  getFaculty, getDefaultTrack, getFacultyTracks,
} from '../content/curriculum';
import { subjectProgress, sessionState, buildDailyChallenge } from '../features/learn/sessions';
import {
  getProgress, levelInfo, nextHeartIn, getDailyChallengeResult,
  getDailyProgress, setDailyGoal,
} from '../features/learn/progress';
import { getReviewSummary, requestReviewIntent, requestContinueIntent, isReviewDoneToday } from '../features/learn/srs';
import { getResume, clearResume, requestResumeIntent } from '../features/learn/sessionResume';
import { LeagueCard, DailyQuests, HeartsShop, StreakFreezeShop } from '../features/learn/Gamification';
import { track } from '../lib/analytics';

/**
 * لوحة الرئيسية — تركّز على سؤال واحد: «ما الخطوة التالية؟».
 *
 * 1) بطاقة واحدة بارزة لمتابعة المسار.
 * 2) إجراءان ثانويان (تحدي اليوم / مراجعة الأخطاء).
 * 3) شريط أرقام هادئ.
 * 4) كل ما تبقّى خلف أقسام قابلة للفتح.
 */
export default function Dashboard({ profile, session, switchTab }) {
  const [cloud, setCloud] = useState(null);
  const [cloudError, setCloudError] = useState(false);
  const [progress, setProgress] = useState(() => getProgress());
  const [reviewDue, setReviewDue] = useState(() => getReviewSummary().due);
  const [goalOpen, setGoalOpen] = useState(false);

  useEffect(() => {
    const onChange = () => setProgress(getProgress());
    window.addEventListener('meddy-progress-change', onChange);
    return () => window.removeEventListener('meddy-progress-change', onChange);
  }, []);

  useEffect(() => {
    const syncReview = () => setReviewDue(getReviewSummary().due);
    window.addEventListener('meddy-srs-change', syncReview);
    window.addEventListener('meddy-progress-change', syncReview);
    return () => {
      window.removeEventListener('meddy-srs-change', syncReview);
      window.removeEventListener('meddy-progress-change', syncReview);
    };
  }, []);

  useEffect(() => {
    if (!session?.user?.id) return;
    let alive = true;
    getDashboardStats(session.user.id)
      .then((data) => { if (alive) setCloud(data); })
      .catch(() => { if (alive) setCloudError(true); });
    return () => { alive = false; };
  }, [session?.user?.id]);

  const faculty = facultySlugToKey(profile?.faculty_slug);
  const facultyDef = getFaculty(faculty);
  const lvl = levelInfo(progress.xp);
  const maxHearts = lvl.maxHearts;
  const heartTimer = nextHeartIn(progress);
  const daily = getDailyProgress();

  const startReview = () => {
    track('home_cta_click', { cta: 'review' });
    requestReviewIntent();
    switchTab?.('learn');
  };

  /** يفتح الجلسة التالية مباشرة بدل الاكتفاء بفتح تبويب التعلّم. */
  const openNext = () => {
    track('continue_intent', { from: 'dashboard' });
    if (nextUp?.subject && nextUp?.session) {
      requestContinueIntent({ subjectId: nextUp.subject.id, sessionId: nextUp.session.id });
    }
    switchTab?.('learn');
  };

  /** يستأنف الجلسة المقطوعة من نفس السؤال. */
  const resumeSession = () => {
    if (!resume) return;
    track('home_cta_click', { cta: 'resume' });
    requestResumeIntent(resume);
    switchTab?.('learn');
  };

  const dismissResume = () => {
    clearResume();
    setResume(null);
  };

  const chooseGoal = (xp) => {
    setDailyGoal(xp);
    track('goal_set', { xp, where: 'dashboard' });
    setProgress(getProgress());
    setGoalOpen(false);
    toast.success(`هدف اليوم: ${xp} XP`);
  };

  /* ── التالي في المسار ───────────────────────────────────────────────────── */
  const nextUp = useMemo(() => {
    const tracks = getFacultyTracks(faculty);
    for (const tr of tracks) {
      for (const unit of tr.units) {
        for (const subject of unit.subjects || []) {
          const st = subjectProgress(subject, progress.completed);
          if (!st.total || st.allPassed) continue;
          const idx = st.sessions.findIndex((_, i) => sessionState(st.sessions, progress.completed, i) === 'current');
          const nextSession = idx >= 0 ? st.sessions[idx] : st.sessions[0];
          return {
            unit, subject, session: nextSession, st,
            label: unit.year ? `السنة ${unit.year}` : tr.label,
          };
        }
      }
    }
    return null;
  }, [faculty, progress.completed]);

  const dailySession = useMemo(() => {
    const seen = new Set();
    const all = [];
    getFacultyTracks(faculty).forEach((tr) => tr.units.forEach((u) => (u.subjects || []).forEach((s) => {
      if (seen.has(s.id)) return;
      seen.add(s.id);
      all.push(s);
    })));
    return buildDailyChallenge(all, faculty);
  }, [faculty]);
  const dailyDone = getDailyChallengeResult();
  const reviewDoneToday = isReviewDoneToday();
  const [resume, setResume] = useState(() => getResume());

  const subjectCounts = {};
  (cloud?.wrongAnswers || []).forEach((w) => {
    const s = w.subject || 'غير محدد';
    subjectCounts[s] = (subjectCounts[s] || 0) + 1;
  });
  const topSubjects = Object.entries(subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxCount = Math.max(...topSubjects.map(([, c]) => c), 1);

  const academic = profile?.subject_levels || {};

  return (
    <Page width="wide">
      <PageHeader
        title={`أهلاً ${profile?.full_name?.split(' ')[0] || 'بك'}`}
        description={facultyDef.label}
        actions={(
          <div className="flex items-center gap-2">
            <Badge tone="brand"><Sparkles size={12} /> المستوى {lvl.level}</Badge>
            <StreakCard userId={session?.user?.id} />
          </div>
        )}
      />

      {/* ── تذكير واحد بلطف عند تفويت يوم ─────────────────────────────────── */}
      <ReminderBanner
        onContinue={() => {
          track('home_cta_click', { cta: 'reminder_continue' });
          openNext();
        }}
      />

      {/* ── استئناف جلسة قُطعت ────────────────────────────────────────────── */}
      {resume && (
        <Panel className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warn/10 text-warn">
              <RotateCcw size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-content">لديك جلسة لم تُكملها</p>
              <p className="truncate text-[11px] text-content-subtle">
                {resume.subjectName || 'جلستك'} · {resume.sessionTitle || ''} · السؤال{' '}
                <span className="nums">{Math.min((resume.nextIndex || 0) + 1, resume.total || 0)}</span>
                {resume.total ? <span className="nums"> / {resume.total}</span> : null}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="primary" size="sm" onClick={resumeSession}>
              <Play size={14} /> استئناف
            </Button>
            <button
              type="button"
              onClick={dismissResume}
              aria-label="تجاهل الجلسة غير المكتملة"
              className="rounded-lg p-1.5 text-content-subtle transition-colors hover:text-content"
            >
              <X size={15} />
            </button>
          </div>
        </Panel>
      )}

      {/* ── الخطوة التالية + إجراءان ثانويان ─────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="relative flex flex-col justify-between overflow-hidden p-5 sm:p-6 lg:col-span-2">
          <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-ink">
              <BookOpen size={13} /> التالي في مسارك
            </div>
            {nextUp ? (
              <>
                <h2 className="mt-2 truncate text-2xl font-bold text-content">{nextUp.subject.ar}</h2>
                <p className="mt-1 truncate text-sm text-content-muted">
                  {nextUp.label} · {nextUp.session?.title || 'الجلسة الأولى'}
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <ProgressBar value={nextUp.st.pct} className="flex-1" />
                  <span className="nums shrink-0 text-xs font-semibold text-content-muted">
                    {nextUp.st.passed}/{nextUp.st.total} جلسة
                  </span>
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-2 text-2xl font-bold text-content">ابدأ مسارك الدراسي</h2>
                <p className="mt-1 text-sm text-content-muted">اختر مادتك الأولى وابدأ جلستك الأولى.</p>
              </>
            )}
          </div>
          <div className="relative mt-5">
            <Button
              variant="primary"
              onClick={() => {
                track('home_cta_click', { cta: 'hero_continue' });
                openNext();
              }}
            >
              {nextUp ? <Play size={15} /> : <ArrowLeft size={15} />}
              {nextUp ? 'متابعة التعلّم' : 'فتح مسار التعلّم'}
            </Button>
          </div>
        </Panel>

        <div className="grid gap-4">
          {/* هدف اليوم — مرئي فوق الطية */}
          <Panel className="flex flex-col justify-between p-4 sm:col-span-2 lg:col-span-1">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-ink">
                  <Target size={13} /> هدف اليوم
                </div>
                <button
                  type="button"
                  onClick={() => setGoalOpen((v) => !v)}
                  aria-expanded={goalOpen}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-content-subtle transition-colors hover:text-brand"
                >
                  <Pencil size={11} /> تعديل
                </button>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <ProgressRing value={daily.pct} size={72} stroke={7} label={`هدف اليوم ${daily.pct}%`}>
                  <span className="nums text-lg font-bold text-content">{daily.pct}%</span>
                </ProgressRing>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1">
                    <span className="nums text-xl font-bold text-content">{daily.xp}</span>
                    <span className="text-xs text-content-muted">/ {daily.goal} XP</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-content-subtle">
                    {daily.done
                      ? 'أنجزت هدفك اليوم — أحسنت.'
                      : `متبقٍ ${Math.max(0, daily.goal - daily.xp)} XP`}
                  </p>
                  {daily.done && (
                    <Badge tone="success" className="mt-1">
                      <Check size={11} /> مكتمل
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            {goalOpen ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[20, 30, 50, 100].map((xp) => (
                  <button
                    key={xp}
                    type="button"
                    aria-pressed={daily.goal === xp}
                    onClick={() => chooseGoal(xp)}
                    className={`nums rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      daily.goal === xp
                        ? 'border-brand/30 bg-brand/10 text-brand'
                        : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                    }`}
                  >
                    {xp}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-content-subtle">
                {daily.done ? 'ابدأ جلسة إضافية لتثبيت ما تعلّمته.' : 'ابدأ جلسة واحدة لتقترب من هدفك.'}
              </p>
            )}
          </Panel>
        </div>
      </div>

      {/* ── خطة اليوم: تابع، راجع، ثبّت ─────────────────────────────────── */}
      <DailyPlan
        tasks={[
          {
            id: 'continue',
            icon: Play,
            label: 'تابع التعلّم',
            hint: nextUp ? `${nextUp.subject.ar} · ${nextUp.session?.title || 'الجلسة الأولى'}` : 'افتح مسارك واختر مادة',
            done: !!progress.daily?.lessons,
            onClick: () => {
              track('home_cta_click', { cta: 'plan_continue' });
              openNext();
            },
          },
          {
            id: 'review',
            icon: RotateCcw,
            label: 'راجع المستحق',
            hint: reviewDue > 0 ? `${reviewDue} سؤالاً · بلا قلوب` : 'لا مراجعة مستحقة الآن',
            done: reviewDoneToday,
            disabled: reviewDue === 0,
            onClick: reviewDue > 0 ? startReview : () => {
              track('home_cta_click', { cta: 'plan_review_empty' });
              switchTab?.('bank');
            },
          },
          {
            id: 'consolidate',
            icon: Trophy,
            label: 'ثبّت بالتحدي',
            hint: dailyDone ? `أُنجز اليوم · ${dailyDone.score}%` : (dailySession ? 'تحدي اليوم · 10 أسئلة' : 'يُفتح قريباً'),
            done: !!dailyDone,
            onClick: () => {
              track('home_cta_click', { cta: 'plan_consolidate' });
              switchTab?.('practice');
            },
          },
        ]}
      />

      {/* ── عدّاد الامتحان ────────────────────────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2">
        <ExamCountdown />
        <WeeklyPlan />
      </div>

      {/* ── شريط أرقام هادئ ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-border bg-surface-card px-4 py-3">
        <StatusItem icon={Sparkles} tone="text-brand" value={progress.xp} label="XP" />
        <StatusItem
          icon={Heart}
          tone="text-danger"
          value={`${progress.hearts}/${maxHearts}`}
          label="قلوب"
          hint={heartTimer != null ? `بعد ${Math.ceil(heartTimer / 60)} د` : null}
        />
        <StatusItem icon={Flame} tone="text-warn" value={progress.streak?.current || 0} label="يوم متتالي" />
        <StatusItem icon={Gem} tone="text-accent" value={progress.gems || 0} label="جوهرة" />
      </div>

      {/* ── تفاصيل اختيارية ──────────────────────────────────────────────── */}
      <Disclosure
        icon={Trophy}
        title="الإنجازات والمكافآت"
        description="الدوري والمهام اليومية والمتجر"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <LeagueCard />
          <DailyQuests />
          <HeartsShop />
          <StreakFreezeShop />
        </div>
      </Disclosure>

      <Disclosure
        icon={TrendingUp}
        title="نشاطك وتفاصيلك"
        description="ملفاتك ومحادثاتك وموادك"
      >
        <div className="space-y-5">
          {cloud && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MiniStat icon={FolderOpen} label="ملف" value={cloud.documentsCount || 0} tone="text-brand" />
              <MiniStat icon={MessageSquare} label="محادثة" value={cloud.conversationsCount || 0} tone="text-accent" />
              <MiniStat icon={AlertCircle} label="للمراجعة" value={cloud.wrongAnswersCount || 0} tone="text-danger" />
              <MiniStat icon={BookOpen} label="رسالة" value={cloud.messagesCount || 0} tone="text-info" />
            </div>
          )}

          {cloudError && (
            <p className="text-xs text-content-subtle">
              تعذّر تحميل النشاط السحابي الآن — بيانات التعلّم محفوظة على جهازك.
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            <MiniStat icon={Sparkles} label="مواد ممتازة" value={Object.values(academic).filter((l) => l === 'ممتاز').length} tone="text-accent" />
            <MiniStat icon={AlertCircle} label="تحتاج مراجعة" value={Object.values(academic).filter((l) => l === 'ضعيف').length} tone="text-danger" />
            <MiniStat icon={Library} label="مواد مسجلة" value={profile?.target_subjects?.length || 0} tone="text-brand" />
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-content">
              <TrendingUp size={16} className="text-brand" /> أكثر المواد التي تحتاج مراجعة
            </h3>
            {topSubjects.length === 0 ? (
              <EmptyState
                icon={Library}
                title="لا توجد أخطاء محفوظة بعد"
                description="ستظهر هنا بعد أول جلسة."
                actionLabel="ابدأ جلسة"
                onAction={() => switchTab?.('learn')}
                className="mx-auto max-w-md"
                imageSize={48}
              />
            ) : (
              <div className="space-y-3">
                {topSubjects.map(([subject, count]) => (
                  <div key={subject}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate text-content">{subject}</span>
                      <span className="nums shrink-0 font-semibold text-danger">{count}</span>
                    </div>
                    <ProgressBar
                      value={(count / maxCount) * 100}
                      tone="bg-gradient-to-r from-red-500 to-orange-400"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Disclosure>
    </Page>
  );
}

function StatusItem({ icon: Icon, label, value, hint, tone = 'text-content' }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={15} className={tone} />
      <span className="nums text-sm font-bold text-content">{value}</span>
      <span className="text-[11px] text-content-muted">{label}</span>
      {hint && <span className="nums text-[10px] text-content-subtle">· {hint}</span>}
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, tone = 'text-content' }) {
  return (
    <div className="rounded-lg border border-border bg-surface-soft px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-content-muted">
        <Icon size={14} className={tone} />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-xl font-bold text-content nums">{value}</div>
    </div>
  );
}
