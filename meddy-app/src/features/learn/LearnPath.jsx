import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Bookmark, RotateCcw } from 'lucide-react';
import {
  Page, PageHeader,
} from '../../components/ui/Page';
import SegmentedTabs from '../../components/ui/SegmentedTabs';
import {
  FACULTIES, getFaculty, getFacultyTracks, getDefaultTrack, findSubject,
} from '../../content/curriculum';
import { facultySlugToKey } from '../../content';
import {
  buildFreeSession, buildRapidActivity, buildMatchActivity, buildSessions,
} from './sessions';
import {
  getProgress, getMaxHearts, getLevel,
} from './progress';
import { fetchCloudProgress, mergeCloudIntoLocal, flushLessonQueue } from './sync';
import { syncReviewCards } from './srsCloud';
import { buildReviewSession, getReviewSummary, consumeReviewIntent, consumeContinueIntent, consumeStartFirstIntent } from './srs';
import { loadSubject } from '../../content/library';
import { requestAskCoach } from '../../lib/askCoach';
import { consumeResumeIntent, clearResume } from './sessionResume';
import SessionPlayer from './SessionPlayer';
import ActivityPlayer from './ActivityPlayer';
import MistakesBank from './MistakesBank';
import UnitCarousel from './UnitCarousel';
import UnitPath from './UnitPath';
import StageScreen from './StageScreen';
import StreakCard from '../../components/StreakCard';
import { t } from '../../lib/i18n';
import { toast } from '../../lib/toast';
import { track } from '../../lib/analytics';

/**
 * LearnPath — موجّه مستويات المسار:
 *   L0 UnitCarousel (سحب أفقي للوحدات)
 *   L1 UnitPath     (مسار متعرّج للمراحل)
 *   L2 StageScreen  (جلسات المرحلة)
 *   L3 SessionPlayer / ActivityPlayer
 */
export default function LearnPath({ profile, session, switchTab }) {
  const isAdmin = profile?.role === 'admin';
  const lockedFaculty = facultySlugToKey(profile?.faculty_slug);

  const [faculty, setFaculty] = useState(lockedFaculty);
  const [trackId, setTrackId] = useState(() => getDefaultTrack(lockedFaculty).id);
  const [unitId, setUnitId] = useState(null);
  const [unitIndex, setUnitIndex] = useState(0);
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
    const onlyUnit = tr.units.length === 1 ? tr.units[0] : null;
    setUnitId(onlyUnit && onlyUnit.subjects.length ? onlyUnit.id : null);
    setUnitIndex(0);
    setSubjectId(null);
    setActive(null);
  }, [faculty]);

  /* ── تغيير المسار: تصفير الوحدة والمادة ──────────────────────────────── */
  useEffect(() => {
    setUnitId(null);
    setUnitIndex(0);
    setSubjectId(null);
  }, [trackId]);

  const tracks = useMemo(() => getFacultyTracks(faculty), [faculty]);
  const track = tracks.find((x) => x.id === trackId) || tracks[0];
  const unit = unitId ? track.units.find((x) => x.id === unitId) : null;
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

  const startReview = () => {
    const s = buildReviewSession({ limit: 12 });
    if (!s) {
      toast.info('لا توجد أسئلة مستحقة للمراجعة الآن');
      return;
    }
    setActive({ subject: null, session: s, mode: 'review' });
  };

  useEffect(() => {
    if (!consumeReviewIntent()) return;
    const s = buildReviewSession({ limit: 12 });
    if (s) setActive({ subject: null, session: s, mode: 'review' });
    else toast.info('لا توجد أسئلة مستحقة للمراجعة الآن');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── نيّة المتابعة من الرئيسية: افتح الجلسة التالية مباشرة ─────────────── */
  useEffect(() => {
    let alive = true;
    const intent = consumeContinueIntent();
    if (!intent?.subjectId) return undefined;

    (async () => {
      const subj = findSubject(faculty, intent.subjectId);
      if (!subj) {
        toast.info('هذه المادة ليست ضمن مسارك الحالي');
        return;
      }
      let sessions = buildSessions(subj);
      if (!sessions.length) {
        await loadSubject(subj.id);
        sessions = buildSessions(subj);
      }
      if (!alive) return;
      if (!sessions.length) {
        toast.info('أسئلة هذه المادة تُفتح قريباً');
        return;
      }
      const done = getProgress().completed || {};
      const target = sessions.find((s) => s.id === intent.sessionId)
        || sessions.find((s) => !done[s.id])
        || sessions[0];
      setActive({ subject: subj, session: target, mode: 'normal' });
    })();

    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── نيّة بدء أول جلسة بعد التعريف بالمنصة ───────────────────────────── */
  useEffect(() => {
    if (!consumeStartFirstIntent()) return undefined;
    let alive = true;

    (async () => {
      const done = getProgress().completed || {};
      const allUnits = getFacultyTracks(faculty).flatMap((tr) => tr.units);
      for (const u of allUnits) {
        for (const subj of u.subjects || []) {
          let sessions = buildSessions(subj);
          if (!sessions.length) {
            await loadSubject(subj.id);
            sessions = buildSessions(subj);
          }
          if (!alive) return;
          if (sessions.length) {
            const target = sessions.find((s) => !done[s.id]) || sessions[0];
            setActive({ subject: subj, session: target, mode: 'normal' });
            return;
          }
        }
      }
    })();

    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── نيّة استئناف جلسة قُطعت ──────────────────────────────────────────── */
  useEffect(() => {
    const r = consumeResumeIntent();
    if (!r) return undefined;
    let alive = true;

    (async () => {
      const allUnits = getFacultyTracks(faculty).flatMap((tr) => tr.units);
      const subject = allUnits.flatMap((u) => u.subjects || []).find((s) => s.id === r.subjectId);
      if (!subject) {
        clearResume();
        return;
      }

      let sessions = buildSessions(subject);
      if (!sessions.length) {
        await loadSubject(subject.id);
        sessions = buildSessions(subject);
      }
      if (!alive) return;

      const target = sessions.find((s) => s.id === r.sessionId);
      // لا نترك النقر بلا نتيجة: إن تغيّرت الجلسات نفتح شاشة المادة.
      if (!target) {
        setSubjectId(subject.id);
        return;
      }

      setActive({
        subject,
        session: target,
        mode: 'normal',
        resumeIndex: Math.min(r.nextIndex || 0, target.questions.length - 1),
        resumeAnswers: Array.isArray(r.answers) ? r.answers : [],
      });
    })();

    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openUnit = (u) => {
    setUnitId(u.id);
    setSubjectId(null);
    const idx = track.units.findIndex((x) => x.id === u.id);
    setUnitIndex(idx < 0 ? 0 : idx);
  };

  /* ── المستويات الأعمق ───────────────────────────────────────────────── */
  if (activity) {
    return (
      <ActivityPlayer
        activity={activity.data}
        subject={activity.subject}
        onBack={() => setActivity(null)}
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
        onBack={() => setActive(null)}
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

  /* ── L0 / L1 ────────────────────────────────────────────────────────── */
  const statusActions = (
    <div className="flex flex-wrap items-center gap-2">
      <StreakCard userId={session?.user?.id} />
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs">
        <Heart size={13} className="text-danger" />
        <span className="nums font-semibold text-content">{progress.hearts}/{maxHearts}</span>
      </span>
      {reviewDue > 0 && (
        <button
          type="button"
          onClick={startReview}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand/15"
        >
          <RotateCcw size={13} /> مراجعة
          <span className="nums rounded bg-brand/15 px-1.5 text-[10px]">{reviewDue}</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => setShowMistakes(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
      >
        <Bookmark size={13} /> الأخطاء
        {mistakesCount > 0 && (
          <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">{mistakesCount}</span>
        )}
      </button>
    </div>
  );

  if (!unit) {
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

        <UnitCarousel
          units={track.units}
          completed={progress.completed}
          index={unitIndex}
          onIndexChange={(i) => {
            setUnitIndex(i);
            const u = track.units[i];
            if (u) setUnitId(u.id);
          }}
          onOpenUnit={openUnit}
        />

        {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
      </Page>
    );
  }

  /* L1: داخل الوحدة — المسار المتعرّج */
  return (
    <Page>
      <div className="flex justify-end">{statusActions}</div>
      <UnitPath
        unit={unit}
        completed={progress.completed}
        onBack={() => {
          setUnitId(null);
          setSubjectId(null);
        }}
        onOpenStage={(subj) => setSubjectId(subj.id)}
      />
      {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
    </Page>
  );
}