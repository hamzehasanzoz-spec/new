import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Trophy, Sparkles, CalendarDays, Play, Check, Lock, ArrowLeft,
  Zap, Puzzle, BookOpen, Flame, Heart, Target,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import {
  getFaculty, getFacultyTracks,
} from '../../content/curriculum';
import { getSystem, facultySlugToKey } from '../../content';
import {
  buildDailyChallenge, buildFreeSession, buildStageChallenge,
  buildRapidActivity, buildMatchActivity, subjectProgress,
} from '../learn/sessions';
import {
  getProgress, getDailyChallengeResult, getChallengeResult,
} from '../learn/progress';
import SessionPlayer from '../learn/SessionPlayer';
import ActivityPlayer from '../learn/ActivityPlayer';
import { toast } from '../../lib/toast';

export default function ChallengeHub({ profile, session, switchTab }) {
  const faculty = facultySlugToKey(profile?.faculty_slug);
  const facultyDef = getFaculty(faculty);
  const tracks = useMemo(() => getFacultyTracks(faculty), [faculty]);

  const [progress, setProgress] = useState(() => getProgress());
  const [active, setActive] = useState(null); // {kind, subject, session, mode}
  const [activity, setActivity] = useState(null); // {subject, data}

  useEffect(() => {
    const onChange = () => setProgress(getProgress());
    window.addEventListener('meddy-progress-change', onChange);
    return () => window.removeEventListener('meddy-progress-change', onChange);
  }, []);

  /* ── اختيار السنة/المسار الحالي ─────────────────────────────────────────── */
  const yearsTrack = tracks.find((t) => t.kind === 'years');
  const yearUnit = yearsTrack?.units.find((u) => String(u.year) === String(profile?.year));
  const primary = useMemo(() => {
    if (yearUnit && yearUnit.subjects.length) {
      return { label: `السنة ${yearUnit.year}`, subjects: yearUnit.subjects };
    }
    for (const tr of tracks) {
      const unit = tr.units.find((u) => u.subjects.length > 0);
      if (unit) return { label: tr.kind === 'years' ? unit.title : tr.label, subjects: unit.subjects };
    }
    return { label: 'لا يوجد محتوى', subjects: [] };
  }, [tracks, yearUnit]);

  const allSubjects = useMemo(() => {
    const seen = new Set();
    const out = [];
    tracks.forEach((tr) => tr.units.forEach((u) => u.subjects.forEach((s) => {
      if (seen.has(s.id)) return;
      seen.add(s.id);
      out.push(s);
    })));
    return out;
  }, [tracks]);

  const dailySession = useMemo(() => buildDailyChallenge(allSubjects, faculty), [allSubjects, faculty]);
  const dailyDone = getDailyChallengeResult();

  const startDaily = () => {
    if (!dailySession) {
      toast.info('لا يوجد محتوى كافٍ للتحدي اليومي بعد');
      return;
    }
    setActive({ kind: 'daily', session: dailySession, mode: 'daily' });
  };

  const startFree = (subject) => {
    const s = buildFreeSession(subject);
    if (!s) {
      toast.info('لا يوجد محتوى كافٍ لهذه المادة بعد');
      return;
    }
    setActive({ kind: 'free', subject, session: s, mode: 'free' });
  };

  const startChallenge = (subject) => {
    const s = buildStageChallenge(subject);
    if (!s || s.questions.length < 4) {
      toast.info('المحتوى غير كافٍ لتحدي المادة بعد');
      return;
    }
    setActive({ kind: 'challenge', subject, session: s, mode: 'challenge' });
  };

  const startActivity = (subject, type) => {
    const data = type === 'rapid' ? buildRapidActivity(subject) : buildMatchActivity(subject);
    if (!data) {
      toast.info('لا يوجد محتوى كافٍ لهذا النشاط');
      return;
    }
    setActivity({ subject, data });
  };

  if (active) {
    return (
      <SessionPlayer
        subject={active.subject}
        session={active.session}
        mode={active.mode}
        userId={session?.user?.id}
        onBack={() => setActive(null)}
        onActivity={active.subject ? (type) => startActivity(active.subject, type) : undefined}
      />
    );
  }

  if (activity) {
    return (
      <ActivityPlayer
        activity={activity.data}
        subject={activity.subject}
        onBack={() => setActivity(null)}
      />
    );
  }

  const maxHearts = progress.hearts;
  const challengeCount = Object.keys(progress.challenges || {}).length;

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12 relative" dir="rtl">
      <div className="pointer-events-none absolute -top-10 right-0 w-64 h-64 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute top-64 -left-10 w-56 h-56 rounded-full bg-accent/10 blur-3xl" />

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-content flex items-center gap-2">
            <Trophy size={24} className="text-brand" /> التحدي
          </h1>
          <p className="text-sm text-content-muted">{facultyDef.label} · {primary.label}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Stat icon={Sparkles} value={progress.xp} color="text-brand" />
          <Stat icon={Trophy} value={challengeCount} color="text-warn" />
          <Stat icon={Heart} value={`${maxHearts}`} color="text-danger" />
        </div>
      </div>

      {/* ── التحدي اليومي ─────────────────────────────────────────────────── */}
      <Card variant="elevated" className="p-5 space-y-4 relative overflow-hidden" hover={false}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shrink-0">
              <CalendarDays size={24} />
            </div>
            <div>
              <h2 className="font-extrabold text-content">التحدي اليومي</h2>
              <p className="text-xs text-content-muted mt-0.5">
                {dailySession ? `${dailySession.questions.length} أسئلة مختلطة · مرة واحدة يومياً · بلا قلوب` : 'بانتظار المحتوى'}
              </p>
            </div>
          </div>
          {dailyDone ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent bg-accent/10 border border-accent/20 rounded-full px-2.5 py-1">
              <Check size={13} /> لُعب اليوم
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-warn bg-warn/10 border border-warn/20 rounded-full px-2.5 py-1">
              <Flame size={13} /> متاح الآن
            </span>
          )}
        </div>

        {dailyDone ? (
          <div className="flex items-center justify-between gap-3 bg-surface-soft border border-border rounded-xl p-3">
            <div className="text-sm text-content-muted">
              نتيجتك اليوم: <span className="font-bold text-content nums">{dailyDone.score}%</span>
              {dailyDone.xp > 0 && <span className="text-accent"> · +{dailyDone.xp} XP</span>}
            </div>
            <span className="text-[11px] text-content-subtle">عد غداً لتحدٍ جديد</span>
          </div>
        ) : (
          <Button variant="primary" size="sm" onClick={startDaily} disabled={!dailySession}>
            <Play size={15} /> ابدأ التحدي اليومي
          </Button>
        )}
      </Card>

      {/* ── تحدي المادة ───────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-content flex items-center gap-2">
              <Target size={18} className="text-brand" /> تحديات المواد
            </h2>
            <p className="text-xs text-content-subtle">تفتح بعد إكمال كل جلسات المادة · 20 سؤالاً · النجاح 80%</p>
          </div>
        </div>

        {primary.subjects.length === 0 ? (
          <Card variant="default" className="p-8 text-center space-y-3" hover={false}>
            <div className="w-14 h-14 mx-auto rounded-2xl bg-surface-soft border border-border flex items-center justify-center">
              <BookOpen size={24} className="text-content-subtle" />
            </div>
            <p className="text-sm text-content-muted">لا توجد مواد لهذه السنة بعد. أضفها من قالب المنهاج.</p>
            {switchTab && <Button variant="outline" size="sm" onClick={() => switchTab('learn')}>فتح مسار التعلّم</Button>}
          </Card>
        ) : (
          <div className="space-y-2">
            {primary.subjects.map((subj) => {
              const st = subjectProgress(subj, progress.completed);
              const best = getChallengeResult(subj.id);
              const unlocked = st.allPassed && st.questions >= 4;
              const sys = getSystem(subj.system);
              const Icon = subj.icon || sys.icon;
              return (
                <Card key={subj.id} variant="default" className="p-4" hover={false}>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}
                    >
                      <Icon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-content truncate">{subj.ar}</span>
                        {best && <span className="text-[10px] text-accent font-bold">أُجتيز {best.score}%</span>}
                      </div>
                      <div className="text-[11px] text-content-subtle">
                        {st.passed}/{st.total} جلسة · {st.questions} سؤال
                        {!st.allPassed && ' · أكمل الجلسات أولاً'}
                      </div>
                    </div>
                    {unlocked ? (
                      <Button variant="primary" size="sm" onClick={() => startChallenge(subj)}>
                        <Play size={14} /> ابدأ
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-content-subtle bg-surface-soft border border-border rounded-lg px-2 py-1">
                        <Lock size={12} /> {st.allPassed ? 'محتوى غير كافٍ' : 'مغلق'}
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ── تدريب حر ──────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-content flex items-center gap-2">
            <Zap size={18} className="text-accent" /> تدريب حر
          </h2>
          <p className="text-xs text-content-subtle">بلا قلوب وبلا XP — تدرّب على أي مادة دون ضغط</p>
        </div>

        {primary.subjects.length === 0 ? null : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {primary.subjects.map((subj) => {
              const rapid = buildRapidActivity(subj);
              const match = buildMatchActivity(subj);
              return (
                <div key={subj.id} className="bg-surface-card border border-border rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-content truncate">{subj.ar}</span>
                    <button
                      type="button"
                      onClick={() => startFree(subj)}
                      className="text-[11px] font-bold text-brand hover:underline shrink-0"
                    >
                      تدريب حر
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!rapid}
                      onClick={() => startActivity(subj, 'rapid')}
                      className={`inline-flex items-center gap-1 text-[10px] font-bold rounded-lg px-2 py-1 border transition-colors ${
                        rapid ? 'border-border text-content-muted hover:border-brand/40 hover:text-brand' : 'border-border text-content-subtle opacity-50'
                      }`}
                    >
                      <Zap size={11} /> Rapid Fire
                    </button>
                    <button
                      type="button"
                      disabled={!match}
                      onClick={() => startActivity(subj, 'match')}
                      className={`inline-flex items-center gap-1 text-[10px] font-bold rounded-lg px-2 py-1 border transition-colors ${
                        match ? 'border-border text-content-muted hover:border-brand/40 hover:text-brand' : 'border-border text-content-subtle opacity-50'
                      }`}
                    >
                      <Puzzle size={11} /> مطابقة
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Card variant="default" className="p-4 text-center" hover={false}>
        <p className="text-[11px] text-content-subtle">
          التحدي اليومي وتحدي المادة لا يستهلكان القلوب. المكافآت تُمنح مرة واحدة فقط لكل تحدي.
        </p>
      </Card>
    </div>
  );
}

function Stat({ icon: Icon, value, color }) {
  return (
    <motion.div
      key={String(value)}
      initial={{ scale: 1.15 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
      className="flex items-center gap-1 bg-surface-card border border-border rounded-xl px-2.5 py-1.5"
    >
      <Icon size={16} className={color} />
      <span className="text-sm font-bold text-content nums">{value}</span>
    </motion.div>
  );
}
