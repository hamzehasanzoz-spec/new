import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Layers } from 'lucide-react';
import {
  Page, PageHeader,
} from '../../components/ui/Page';
import SegmentedTabs from '../../components/ui/SegmentedTabs';
import EmptyState from '../../components/ui/EmptyState';
import {
  FACULTIES, getFaculty, getFacultyTracks, getDefaultTrack, findSubject,
} from '../../content/curriculum';
import { facultySlugToKey } from '../../content';
import {
  buildFreeSession, buildRapidActivity, buildMatchActivity, activeUnitFor,
} from './sessions';
import {
  getProgress, getMaxHearts, getLevel,
} from './progress';
import { fetchCloudProgress, mergeCloudIntoLocal, flushLessonQueue } from './sync';
import { syncReviewCards } from './srsCloud';
import { getReviewSummary } from './srs';
import { requestAskCoach } from '../../lib/askCoach';
import { coachMascotAPI } from '../../lib/mascotApi';
import SessionPlayer from './SessionPlayer';
import ActivityPlayer from './ActivityPlayer';
import MistakesBank from './MistakesBank';
import UnitSwitcher from './UnitSwitcher';
import UnitPath from './UnitPath';
import StageScreen from './StageScreen';
import { t } from '../../lib/i18n';
import { toast } from '../../lib/toast';
import { track } from '../../lib/analytics';
import { useLearnPathIntents } from './useLearnPathIntents';
import LearnPathStatusActions from './LearnPathStatusActions';

/**
 * LearnPath — موجّه مستويات المسار (المسار أولاً):
 *   المسار        الوحدة الحالية مباشرة + شريط تبديل الوحدات + UnitPath
 *   L2 StageScreen  (جلسات المرحلة)
 *   L3 SessionPlayer / ActivityPlayer
 */
export default function LearnPath({ profile, session, switchTab }) {
  const isAdmin = profile?.role === 'admin';
  const lockedFaculty = facultySlugToKey(profile?.faculty_slug);

  const [faculty, setFaculty] = useState(lockedFaculty);
  const [trackId, setTrackId] = useState(() => getDefaultTrack(lockedFaculty).id);
  const [unitId, setUnitId] = useState(null);
  const [subjectId, setSubjectId] = useState(null);
  const [active, setActive] = useState(null);
  const [activity, setActivity] = useState(null);
  const [showMistakes, setShowMistakes] = useState(false);
  const [progress, setProgress] = useState(() => getProgress());
  const [reviewDue, setReviewDue] = useState(() => getReviewSummary().due);

  /* ── التقدّم: أحداث + تحديث دوري + مزامنة سحابية ─────────────────────── */
  useEffect(() => {
    const onChange = () => setProgress(getProgress());
    window.addEventListener('meddy-progress-change', onChange);
    const timer = setInterval(() => setProgress(getProgress()), 30000);
    return () => {
      window.removeEventListener('meddy-progress-change', onChange);
      clearInterval(timer);
    };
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
    const uid = session?.user?.id;
    if (!uid) return;
    // 1) ارفع ما علق في الصادر، 2) اسحب التقدّم السحابي، 3) ادمجه محلياً.
    const pull = () => flushLessonQueue(uid)
      .then(() => fetchCloudProgress(uid))
      .then((rows) => mergeCloudIntoLocal(rows));
    pull();
    // بطاقات المراجعة: سحب + دمج + رفع ما هو أحدث محلياً (أفضل جهد)
    syncReviewCards(uid);
    // عند عودة الاتصال: أعد المحاولة بلا تدخل من الطالب
    const onOnline = () => { pull(); syncReviewCards(uid); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [session]);

  /* ── تغيير الكلية: إعادة ضبط المسار والوحدة ──────────────────────────── */
  const prevFacultyRef = useRef(faculty);
  useEffect(() => {
    // التصفير عند تغيير الكلية فقط. المقارنة بالقيمة السابقة (لا بمعلوم أول تشغيل)
    // تجعل التأثير آمناً مع إعادة تشغيل Effects في StrictMode.
    if (prevFacultyRef.current === faculty) return;
    prevFacultyRef.current = faculty;
    const tr = getDefaultTrack(faculty);
    setTrackId(tr.id);
    setUnitId(null);
    setSubjectId(null);
    setActive(null);
  }, [faculty]);

  /* ── تغيير المسار: تصفير الوحدة والمادة ──────────────────────────────── */
  useEffect(() => {
    setUnitId(null);
    setSubjectId(null);
  }, [trackId]);

  const tracks = useMemo(() => getFacultyTracks(faculty), [faculty]);
  const selectedTrack = tracks.find((x) => x.id === trackId) || tracks[0];
  const unit = useMemo(() => {
    if (!selectedTrack) return null;
    if (unitId) {
      const picked = selectedTrack.units.find((x) => x.id === unitId);
      if (picked) return picked;
    }
    return activeUnitFor(selectedTrack.units, progress.completed);
  }, [selectedTrack, unitId, progress.completed]);
  const subject = subjectId ? findSubject(faculty, subjectId) : null;
  const facultyDef = getFaculty(faculty);

  const maxHearts = getMaxHearts(getLevel(progress.xp));
  const mistakesCount = Object.keys(progress.mistakes || {}).length;

  /* ── الأدوات ────────────────────────────────────────────────────────── */
  const startSession = (subj, sess, mode = 'normal') => {
    const p = getProgress();
    if (mode !== 'free' && mode !== 'challenge' && p.hearts <= 0) {
      track('hearts_blocked', { mode, subject: subj?.id || '' });
      toast.error('لا توجد قلوب — تتجدد قلباً كل ساعة أو اشحنها بالجواهر');
      return;
    }
    setActive({ subject: subj, session: sess, mode });
  };

  const startFree = (subj) => {
    const s = buildFreeSession(subj);
    if (!s) return toast.info('هذه المادة تحتاج مزيداً من الأسئلة — جرّب مادة أخرى');
    startSession(subj, s, 'free');
  };

  const startActivity = (subj, type) => {
    const data = type === 'rapid' ? buildRapidActivity(subj) : buildMatchActivity(subj);
    if (!data) return toast.info('هذا النشاط يحتاج مزيداً من الأسئلة — جرّب جلسة عادية');
    setActivity({ subject: subj, data });
  };

  const { startReview } = useLearnPathIntents({ faculty, setActive, setSubjectId });

  /* ── المستويات الأعمق ───────────────────────────────────────────────── */
  const leavePlayer = (kind) => {
    coachMascotAPI.idle();
    if (kind === 'activity') setActivity(null);
    else setActive(null);
  };

  if (activity) {
    return (
      <ActivityPlayer
        activity={activity.data}
        subject={activity.subject}
        onBack={() => leavePlayer('activity')}
      />
    );
  }

  if (active) {
    return (
      <SessionPlayer
        key={`${active.mode}:${active.session?.id || 'session'}`}
        subject={active.subject}
        session={active.session}
        mode={active.mode}
        userId={session?.user?.id}
        initialIndex={active.resumeIndex || 0}
        initialAnswers={active.resumeAnswers || []}
        onBack={() => leavePlayer('session')}
        onNext={(next) => setActive((cur) => ({ subject: cur.subject, session: next, mode: 'normal' }))}
        onReviewWrong={(wrong) => setActive((cur) => ({
          subject: cur.subject,
          session: {
            id: `retry#${cur.session?.id || 'session'}#${Date.now()}`,
            index: 0,
            subjectId: cur.subject?.id,
            title: 'مراجعة أخطائك',
            questions: wrong,
            partial: false,
            passScore: 0,
            retry: true,
          },
          mode: 'retry',
        }))}
        onActivity={active.mode === 'review' || active.mode === 'retry' ? undefined : (type) => startActivity(active.subject, type)}
        onAsk={switchTab ? (q) => {
          if (requestAskCoach({ question: q, subject: active.subject })) switchTab('chat');
        } : undefined}
      />
    );
  }

  if (subject) {
    return (
      <>
        <StageScreen
          subject={subject}
          progress={progress}
          onBack={() => setSubjectId(null)}
          onStartSession={startSession}
          onStartFree={startFree}
          onStartActivity={startActivity}
          onOpenMistakes={() => setShowMistakes(true)}
          mistakesCount={mistakesCount}
        />
        {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
      </>
    );
  }

  /* ── المسار: الوحدة الحالية مباشرة ───────────────────────────────────── */
  const statusActions = (
    <LearnPathStatusActions
      userId={session?.user?.id}
      hearts={progress.hearts}
      maxHearts={maxHearts}
      reviewDue={reviewDue}
      mistakesCount={mistakesCount}
      onReview={startReview}
      onMistakes={() => setShowMistakes(true)}
    />
  );

  const openUnit = (u) => {
    setUnitId(u.id);
    setSubjectId(null);
  };

  return (
    <Page>
      <PageHeader
        title={t('learn.title')}
        description={facultyDef.label}
        actions={statusActions}
      />

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          {FACULTIES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFaculty(f.id)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                faculty === f.id
                  ? 'border-brand/30 bg-brand/10 text-brand'
                  : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {tracks.length > 1 && (
        <SegmentedTabs
          items={tracks.map((tr) => ({ id: tr.id, label: tr.label }))}
          value={trackId}
          onChange={setTrackId}
          idBase="track"
        />
      )}

      {unit ? (
        <>
          <UnitSwitcher
            units={selectedTrack.units}
            activeId={unit.id}
            completed={progress.completed}
            onSelect={openUnit}
          />
          <UnitPath
            unit={unit}
            completed={progress.completed}
            onOpenStage={(subj) => setSubjectId(subj.id)}
          />
        </>
      ) : (
        <EmptyState
          variant="compact"
          icon={Layers}
          title="لا توجد وحدات في هذا المسار بعد"
          description="ستظهر الوحدات هنا فور تجهيز المنهاج."
        />
      )}

      {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
    </Page>
  );
}