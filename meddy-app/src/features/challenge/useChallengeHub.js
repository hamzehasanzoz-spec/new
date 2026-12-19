import { useEffect, useMemo, useState } from 'react';
import { getFacultyTracks } from '../../content/curriculum';
import { facultySlugToKey } from '../../content';
import {
  buildDailyChallenge, buildFreeSession, buildStageChallenge,
  buildRapidActivity, buildMatchActivity,
} from '../learn/sessions';
import {
  getProgress, getDailyChallengeResult, getSubjectAccuracy,
} from '../learn/progress';
import { buildReviewSession, getReviewCards } from '../learn/srs';
import { buildReviewQueue } from '../learn/insights';
import { toast } from '../../lib/toast';
import { requestAskCoach } from '../../lib/askCoach';

/**
 * useChallengeHub — منطق «تدرّب» وحده: المسارات والجلسات والمراجعة الذكية.
 * الشاشة والمكوّنات تستقبل النتيجة فقط، ما يسهّل اختبار المنطق وتقسيم العرض.
 */
export default function useChallengeHub(profile) {
  const faculty = facultySlugToKey(profile?.faculty_slug);
  const tracks = useMemo(() => getFacultyTracks(faculty), [faculty]);

  const [progress, setProgress] = useState(() => getProgress());
  const [active, setActive] = useState(null);
  const [activity, setActivity] = useState(null);
  const [trackId, setTrackId] = useState(null);
  const [practiceId, setPracticeId] = useState(null);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [reviewQueue, setReviewQueue] = useState(() => buildReviewQueue(getReviewCards()));
  const reviewDue = reviewQueue.dueNow;

  useEffect(() => {
    const onChange = () => {
      setProgress(getProgress());
      setReviewQueue(buildReviewQueue(getReviewCards()));
    };
    window.addEventListener('meddy-progress-change', onChange);
    window.addEventListener('meddy-srs-change', onChange);
    return () => {
      window.removeEventListener('meddy-progress-change', onChange);
      window.removeEventListener('meddy-srs-change', onChange);
    };
  }, []);

  const startReview = () => {
    const s = buildReviewSession({ limit: 12 });
    if (!s) {
      toast.info('لا توجد أسئلة مستحقة للمراجعة الآن');
      return;
    }
    setActive({ subject: null, session: s, mode: 'review' });
  };

  /* ── اختيار المسار/السنة ───────────────────────────────────────────────── */
  const selectableTracks = useMemo(
    () => tracks.filter((tr) => tr.units.some((u) => (u.subjects || []).length > 0)),
    [tracks],
  );

  const activeTrack = useMemo(() => {
    if (trackId) return selectableTracks.find((tr) => tr.id === trackId) || selectableTracks[0];
    const yearTrack = selectableTracks.find((tr) => tr.kind === 'years'
      && tr.units.some((u) => String(u.year) === String(profile?.year) && (u.subjects || []).length > 0));
    return yearTrack || selectableTracks[0] || null;
  }, [selectableTracks, trackId, profile?.year]);

  const activeUnit = useMemo(() => {
    if (!activeTrack) return null;
    if (activeTrack.kind === 'years') {
      return activeTrack.units.find((u) => String(u.year) === String(profile?.year) && (u.subjects || []).length > 0)
        || activeTrack.units.find((u) => (u.subjects || []).length > 0)
        || null;
    }
    return activeTrack.units.find((u) => (u.subjects || []).length > 0) || null;
  }, [activeTrack, profile?.year]);

  const subjects = activeUnit?.subjects || [];
  const visibleSubjects = showAllSubjects ? subjects : subjects.slice(0, 5);
  const hiddenSubjects = subjects.length - visibleSubjects.length;

  const allSubjects = useMemo(() => {
    const seen = new Set();
    const out = [];
    tracks.forEach((tr) => tr.units.forEach((u) => (u.subjects || []).forEach((s) => {
      if (seen.has(s.id)) return;
      seen.add(s.id);
      out.push(s);
    })));
    return out;
  }, [tracks]);

  const dailySession = useMemo(() => buildDailyChallenge(allSubjects, faculty), [allSubjects, faculty]);
  const dailyDone = getDailyChallengeResult();

  /* ── نقاط الضعف: أضعف مادتين حسب متوسط درجات الجلسات ───────────────────── */
  const weakSubjects = useMemo(() => {
    const byId = new Map(allSubjects.map((s) => [s.id, s]));
    return getSubjectAccuracy()
      .map((row) => ({ ...row, subject: byId.get(row.subjectId) }))
      .filter((row) => row.subject && row.count >= 1 && row.accuracy < 80)
      .slice(0, 2);
  }, [allSubjects, progress]);

  const practiceSubject = useMemo(
    () => subjects.find((s) => s.id === practiceId) || subjects[0] || null,
    [subjects, practiceId],
  );

  const startDaily = () => {
    if (!dailySession) {
      toast.info('التحدي اليومي يحتاج مزيداً من الأسئلة — ابدأ بجلسة عادية');
      return;
    }
    setActive({ kind: 'daily', session: dailySession, mode: 'daily' });
  };

  const startFree = (subject) => {
    const s = buildFreeSession(subject);
    if (!s) {
      toast.info('هذه المادة تحتاج مزيداً من الأسئلة للتدريب الحر');
      return;
    }
    setActive({ kind: 'free', subject, session: s, mode: 'free' });
  };

  const startChallenge = (subject) => {
    const s = buildStageChallenge(subject);
    if (!s || s.questions.length < 4) {
      toast.info('تحدي المادة يحتاج مزيداً من الأسئلة — واصل جلساتك');
      return;
    }
    setActive({ kind: 'challenge', subject, session: s, mode: 'challenge' });
  };

  const startActivity = (subject, type) => {
    const data = type === 'rapid' ? buildRapidActivity(subject) : buildMatchActivity(subject);
    if (!data) {
      toast.info('هذا النشاط يحتاج مزيداً من الأسئلة — جرّب التحدي اليومي');
      return;
    }
    setActivity({ subject, data });
  };

  const retryWrong = (wrong) => {
    setActive((cur) => (cur ? {
      ...cur,
      mode: 'retry',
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
    } : cur));
  };

  const selectTrack = (id) => {
    setTrackId(id);
    setPracticeId(null);
    setShowAllSubjects(false);
  };

  const askCoach = (question, switchTab) => {
    if (!switchTab) return;
    if (requestAskCoach({ question, subject: active?.subject })) switchTab('chat');
  };

  return {
    progress,
    active,
    setActive,
    activity,
    setActivity,
    trackId,
    practiceId,
    setPracticeId,
    showAllSubjects,
    setShowAllSubjects,
    reviewQueue,
    reviewDue,
    startReview,
    selectableTracks,
    activeTrack,
    subjects,
    visibleSubjects,
    hiddenSubjects,
    dailySession,
    dailyDone,
    weakSubjects,
    practiceSubject,
    startDaily,
    startFree,
    startChallenge,
    startActivity,
    retryWrong,
    selectTrack,
    askCoach,
    challengeCount: Object.keys(progress.challenges || {}).length,
  };
}
