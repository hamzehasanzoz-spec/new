import { useEffect } from 'react';
import { findSubject, getFacultyTracks } from '../../content/curriculum';
import { buildSessions } from './sessions';
import { getProgress } from './progress';
import { buildReviewSession, consumeReviewIntent, consumeContinueIntent, consumeStartFirstIntent } from './srs';
import { loadSubject } from '../../content/library';
import { consumeResumeIntent, clearResume } from './sessionResume';
import { toast } from '../../lib/toast';

/**
 * نوايا الدخول إلى مسار التعلّم من شاشات أخرى (الرئيسية/التعريف/الإشعارات):
 * المراجعة، متابعة الجلسة التالية، أول جلسة، واستئناف جلسة قُطعت.
 * تُستهلك النية مرة واحدة عند تركيب المسار.
 */
export function useLearnPathIntents({ faculty, setActive, setSubjectId }) {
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
      const resumeSubject = allUnits.flatMap((u) => u.subjects || []).find((s) => s.id === r.subjectId);
      if (!resumeSubject) {
        clearResume();
        return;
      }

      let sessions = buildSessions(resumeSubject);
      if (!sessions.length) {
        await loadSubject(resumeSubject.id);
        sessions = buildSessions(resumeSubject);
      }
      if (!alive) return;

      const target = sessions.find((s) => s.id === r.sessionId);
      // لا نترك النقر بلا نتيجة: إن تغيّرت الجلسات نفتح شاشة المادة.
      if (!target) {
        setSubjectId(resumeSubject.id);
        return;
      }

      setActive({
        subject: resumeSubject,
        session: target,
        mode: 'normal',
        resumeIndex: Math.min(r.nextIndex || 0, target.questions.length - 1),
        resumeAnswers: Array.isArray(r.answers) ? r.answers : [],
      });
    })();

    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { startReview };
}
