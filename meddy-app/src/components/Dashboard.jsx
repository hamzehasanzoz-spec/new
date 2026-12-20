import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles, RotateCcw, Play, X,
} from 'lucide-react';
import { Page, PageHeader, Panel, Badge } from './ui/Page';
import Button from './ui/Button';
import { toast } from '../lib/toast';
import ReminderBanner from './ReminderBanner';
import StreakCard from './StreakCard';
import { getDashboardStats } from '../lib/dashboardStats';
import { facultySlugToKey } from '../content';
import { getFaculty, getFacultyTracks } from '../content/curriculum';
import { subjectProgress, sessionState, buildDailyChallenge } from '../features/learn/sessions';
import {
  getProgress, levelInfo, nextHeartIn, getDailyChallengeResult,
  getDailyProgress, setDailyGoal,
} from '../features/learn/progress';
import { getReviewSummary, requestReviewIntent, requestContinueIntent, isReviewDoneToday } from '../features/learn/srs';
import { getResume, clearResume, requestResumeIntent } from '../features/learn/sessionResume';
import { track } from '../lib/analytics';
import DashboardHero from './DashboardHero';
import DashboardPulse from './DashboardPulse';
import DashboardSidebar from './DashboardSidebar';
import DashboardDetails from './DashboardDetails';

/**
 * لوحة الرئيسية — تركّز على سؤال واحد: «ما الخطوة التالية؟».
 *
 * 1) بطاقة واحدة مسيطرة: التالي في المسار.
 * 2) «نبض اليوم»: هدف XP + مراجعة اليوم + التحدي اليومي في شريط واحد.
 * 3) كل ما تبقّى (الخطة الأسبوعية، عدّاد الامتحان، الأرقام، الإنجازات) خلف أقسام قابلة للفتح.
 */
export default function Dashboard({ profile, session, switchTab }) {
  const [cloud, setCloud] = useState(null);
  const [cloudError, setCloudError] = useState(false);
  const [progress, setProgress] = useState(() => getProgress());
  const [reviewDue, setReviewDue] = useState(() => getReviewSummary().due);
  const [goalOpen, setGoalOpen] = useState(false);
  const [resume, setResume] = useState(() => getResume());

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
    if (!session?.user?.id) return undefined;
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
              className="rounded-lg p-1.5 text-content-subtle transition-colors hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              <X size={15} />
            </button>
          </div>
        </Panel>
      )}

      {/* ── شبكة سطح المكتب: المحتوى الأساسي + لمحة جانبية ─────────────────── */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          {/* ── البطاقة المسيطرة: التالي في مسارك ─────────────────────────────── */}
          <DashboardHero
            nextUp={nextUp}
            onContinue={() => {
              track('home_cta_click', { cta: 'hero_continue' });
              openNext();
            }}
          />

          {/* ── نبض اليوم: هدف XP + مراجعة + تحدي —— شريط واحد مضغوط ─────────── */}
          <DashboardPulse
            daily={daily}
            reviewDue={reviewDue}
            reviewDoneToday={reviewDoneToday}
            dailyDone={dailyDone}
            dailySession={dailySession}
            goalOpen={goalOpen}
            onToggleGoal={() => setGoalOpen((v) => !v)}
            onChooseGoal={chooseGoal}
            onReview={startReview}
            onOpenChallenge={() => {
              track('home_cta_click', { cta: 'plan_consolidate' });
              switchTab?.('practice');
            }}
          />
        </div>

        <aside
          aria-label="لمحة سريعة"
          className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <DashboardSidebar
            progress={progress}
            maxHearts={maxHearts}
            heartTimer={heartTimer}
            switchTab={switchTab}
          />
        </aside>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          {/* ── تفاصيل اختيارية ──────────────────────────────────────────────── */}
          <DashboardDetails
            cloud={cloud}
            cloudError={cloudError}
            academic={academic}
            profile={profile}
            topSubjects={topSubjects}
            maxCount={maxCount}
            onStartSession={() => switchTab?.('learn')}
          />
        </div>
      </div>
    </Page>
  );
}
