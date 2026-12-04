import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, Flame, Gem, Sparkles, Play, Check, Lock, ArrowLeft, BookOpen,
  Bookmark, ChevronLeft, ChevronDown, GraduationCap, Layers, Trophy, Zap, Puzzle,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import AnimatedNumber from '../../components/ui/AnimatedNumber';
import {
  FACULTIES, getFaculty, getFacultyTracks, getDefaultTrack, findSubject,
  getPrimer, TYPE_LABELS, trackSubjectCount,
} from '../../content/curriculum';
import { getSystem, facultySlugToKey } from '../../content';
import {
  buildFreeSession, buildStageChallenge, buildRapidActivity, buildMatchActivity,
  subjectProgress, sessionState,
} from './sessions';
import {
  getProgress, getMaxHearts, getLevel, levelInfo, nextHeartIn, getChallengeResult,
} from './progress';
import { fetchCloudProgress, mergeCloudIntoLocal } from './sync';
import { LeagueCard, DailyQuests, HeartsShop } from './Gamification';
import SessionPlayer from './SessionPlayer';
import ActivityPlayer from './ActivityPlayer';
import MistakesBank from './MistakesBank';
import { t } from '../../lib/i18n';
import { toast } from '../../lib/toast';

function fmtCountdown(sec) {
  if (sec == null) return null;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function LearnPath({ profile, session }) {
  const isAdmin = profile?.role === 'admin';
  const lockedFaculty = facultySlugToKey(profile?.faculty_slug);

  const [faculty, setFaculty] = useState(lockedFaculty);
  const [trackId, setTrackId] = useState(() => getDefaultTrack(lockedFaculty).id);
  const [unitId, setUnitId] = useState(() => {
    const tr = getDefaultTrack(lockedFaculty);
    return (tr.units.find((u) => u.subjects.length > 0) || tr.units[0]).id;
  });
  const [openSubjectId, setOpenSubjectId] = useState(null);
  const [active, setActive] = useState(null); // { subject, session, mode }
  const [activity, setActivity] = useState(null); // { subject, data }
  const [showMistakes, setShowMistakes] = useState(false);
  const [primerOpen, setPrimerOpen] = useState(true);
  const [progress, setProgress] = useState(() => getProgress());

  /* ── التقدّم: تحديث فوري + مؤقّت القلوب ─────────────────────────────────── */
  useEffect(() => {
    const onChange = () => setProgress(getProgress());
    window.addEventListener('meddy-progress-change', onChange);
    const timer = setInterval(() => setProgress(getProgress()), 30000);
    return () => {
      window.removeEventListener('meddy-progress-change', onChange);
      clearInterval(timer);
    };
  }, []);

  // جلب التقدّم من السحابة ودمجه مرة واحدة عند الدخول
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;
    fetchCloudProgress(uid).then((rows) => mergeCloudIntoLocal(rows));
  }, [session]);

  useEffect(() => {
    const tr = getDefaultTrack(faculty);
    setTrackId(tr.id);
    setUnitId((tr.units.find((u) => u.subjects.length > 0) || tr.units[0]).id);
    setOpenSubjectId(null);
    setActive(null);
  }, [faculty]);

  useEffect(() => {
    const tr = getFacultyTracks(faculty).find((x) => x.id === trackId);
    if (!tr) return;
    setUnitId((tr.units.find((u) => u.subjects.length > 0) || tr.units[0]).id);
    setOpenSubjectId(null);
  }, [trackId, faculty]);

  useEffect(() => {
    setPrimerOpen(true);
  }, [openSubjectId]);

  const tracks = useMemo(() => getFacultyTracks(faculty), [faculty]);
  const track = tracks.find((x) => x.id === trackId) || tracks[0];
  const unit = track.units.find((x) => x.id === unitId) || track.units[0];
  const subject = openSubjectId ? findSubject(faculty, openSubjectId) : null;
  const facultyDef = getFaculty(faculty);

  const statsById = useMemo(() => {
    const map = {};
    unit.subjects.forEach((s) => { map[s.id] = subjectProgress(s, progress.completed); });
    return map;
  }, [unit, progress.completed]);

  const unitStats = useMemo(() => {
    let total = 0;
    let passed = 0;
    let questions = 0;
    Object.values(statsById).forEach((st) => {
      total += st.total;
      passed += st.passed;
      questions += st.questions;
    });
    return {
      total,
      passed,
      questions,
      pct: total ? Math.round((passed / total) * 100) : 0,
      subjects: unit.subjects.length,
    };
  }, [statsById, unit.subjects.length]);

  const maxHearts = getMaxHearts(getLevel(progress.xp));
  const lvl = levelInfo(progress.xp);
  const heartTimer = nextHeartIn(progress);
  const mistakesCount = Object.keys(progress.mistakes || {}).length;

  const startSession = (subj, sess, mode = 'normal') => {
    const p = getProgress();
    if (mode !== 'free' && mode !== 'challenge' && p.hearts <= 0) {
      toast.error('لا توجد قلوب — تتجدد قلباً كل ساعة أو اشحنها بالجواهر');
      return;
    }
    setActive({ subject: subj, session: sess, mode });
  };

  const startFree = (subj) => {
    const s = buildFreeSession(subj);
    if (!s) {
      toast.info('لا يوجد محتوى كافٍ لهذه المادة بعد');
      return;
    }
    startSession(subj, s, 'free');
  };

  const startActivity = (subj, type) => {
    const data = type === 'rapid' ? buildRapidActivity(subj) : buildMatchActivity(subj);
    if (!data) {
      toast.info('لا يوجد محتوى كافٍ لهذا النشاط بعد');
      return;
    }
    setActivity({ subject: subj, data });
  };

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
        subject={active.subject}
        session={active.session}
        mode={active.mode}
        userId={session?.user?.id}
        onBack={() => setActive(null)}
        onActivity={(type) => startActivity(active.subject, type)}
      />
    );
  }

  /* ── عرض المادة ────────────────────────────────────────────────────────── */
  if (subject) {
    const st = subjectProgress(subject, progress.completed);
    const sys = getSystem(subject.system);
    const Icon = subject.icon || sys.icon;
    const primer = getPrimer(subject);

    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12 relative" dir="rtl">
        <div className="pointer-events-none absolute -top-10 right-0 w-56 h-56 rounded-full bg-brand/10 blur-3xl" />

        <button
          type="button"
          onClick={() => setOpenSubjectId(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-content-muted hover:text-brand transition-colors"
        >
          <ArrowLeft size={16} /> {unit.title}
        </button>

        <Card variant="elevated" className="p-5 space-y-4" hover={false}>
          <div className="flex items-start gap-3">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}>
              <Icon size={26} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-extrabold text-content">{subject.ar}</h1>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-surface-soft border border-border text-content-subtle">{TYPE_LABELS[subject.type]}</span>
              </div>
              <p className="text-xs text-content-subtle">{subject.en}</p>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1 h-2 bg-surface-soft rounded-full overflow-hidden">
                  <motion.div className="h-full bg-brand-gradient rounded-full" initial={{ width: 0 }} animate={{ width: `${st.pct}%` }} />
                </div>
                <span className="text-[11px] text-content-muted nums">{st.passed}/{st.total || 0}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-content-muted">
            <span className="inline-flex items-center gap-1 bg-surface-soft border border-border rounded-lg px-2 py-1">
              <Layers size={13} /> {st.total} جلسة
            </span>
            <span className="inline-flex items-center gap-1 bg-surface-soft border border-border rounded-lg px-2 py-1">
              <BookOpen size={13} /> {st.questions} سؤال
            </span>
            {st.partial && <span className="text-warn font-semibold">محتوى مبدئي — الجلسات تكتمل مع بنك الأسئلة</span>}
            {st.allPassed && <span className="text-accent font-bold">أكملت المادة ✓</span>}
          </div>
        </Card>

        <Card variant="default" className="p-4 space-y-2" hover={false}>
          <button type="button" onClick={() => setPrimerOpen((v) => !v)} className="w-full flex items-center justify-between gap-2">
            <span className="font-bold text-content flex items-center gap-2"><BookOpen size={17} className="text-brand" /> تهيئة المادة</span>
            <ChevronDown size={16} className={`text-content-subtle transition-transform ${primerOpen ? 'rotate-180' : ''}`} />
          </button>
          <AnimatePresence initial={false}>
            {primerOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-2 space-y-3">
                  <p className="text-sm text-content-muted leading-relaxed">{primer.intro}</p>
                  {primer.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {primer.topics.map((tp) => (
                        <span key={tp} className="text-[11px] bg-brand/10 text-brand rounded-full px-2.5 py-1 font-semibold">{tp}</span>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-content-subtle border-t border-border pt-2">{primer.tip}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {st.total === 0 ? (
          <Card variant="default" className="p-8 text-center space-y-2" hover={false}>
            <div className="w-14 h-14 mx-auto rounded-2xl bg-surface-soft border border-border flex items-center justify-center">
              <BookOpen size={24} className="text-content-subtle" />
            </div>
            <h3 className="font-bold text-content">هذه المادة بانتظار المحتوى</h3>
            <p className="text-xs text-content-muted max-w-md mx-auto leading-relaxed">
              الهيكل جاهز، لكن لم تُضف أسئلة بعد. تُضاف الأسئلة من لوحة الإدارة ثم تتحول تلقائياً إلى جلسات من 8–12 سؤالاً.
            </p>
            <Button variant="ghost" size="sm" onClick={() => setOpenSubjectId(null)}>العودة</Button>
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-content">الجلسات</h2>
              <span className="text-[11px] text-content-subtle">النجاح 60% · تُفتح بالترتيب</span>
            </div>

            <div className="flex flex-col items-center gap-7 py-2">
              {st.sessions.map((sess, idx) => {
                const state = sessionState(st.sessions, progress.completed, idx);
                const entry = progress.completed[sess.id];
                const offset = idx % 2 === 0 ? '-translate-x-6' : 'translate-x-6';
                return (
                  <div key={sess.id} className={`relative flex flex-col items-center ${offset}`}>
                    {state === 'current' && (
                      <>
                        <motion.span
                          className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full pointer-events-none"
                          style={{ border: '3px solid var(--brand)' }}
                          animate={{ scale: [1, 1.3], opacity: [0.55, 0] }}
                          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeOut' }}
                        />
                        <motion.span
                          className="absolute -top-6 text-brand"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ repeat: Infinity, duration: 1.2 }}
                        >
                          <Play size={13} className="fill-brand rotate-180" />
                        </motion.span>
                      </>
                    )}

                    <motion.button
                      type="button"
                      onClick={() => {
                        if (state === 'locked') {
                          toast.info('أكمل الجلسة السابقة أولاً');
                          return;
                        }
                        startSession(subject, sess);
                      }}
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.93 }}
                      animate={state === 'current' ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                      transition={state === 'current' ? { repeat: Infinity, duration: 2 } : { type: 'spring', stiffness: 300 }}
                      className={`relative w-16 h-16 rounded-full flex items-center justify-center text-white shadow-elevated ${
                        state === 'done' ? 'bg-accent'
                          : state === 'current' ? 'bg-brand-gradient'
                            : 'bg-surface-soft text-content-subtle border border-border'
                      }`}
                      aria-label={sess.title}
                    >
                      {state === 'done' ? <Check size={28} strokeWidth={3} /> : state === 'locked' ? <Lock size={22} /> : <Play size={26} className="fill-white" />}
                    </motion.button>

                    <div className="mt-2 text-center">
                      <div className="text-[11px] font-bold text-content">{sess.title}</div>
                      <div className="text-[10px] text-content-subtle nums">
                        {sess.questions.length} أسئلة{entry?.score != null ? ` · ${entry.score}%` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {st.total > 0 && (
          <Card variant="default" className="p-4 flex items-center justify-between gap-3" hover={false}>
            <div>
              <div className="font-bold text-content text-sm">تدريب حر</div>
              <div className="text-[11px] text-content-subtle">بدون قلوب وبدون XP · حتى 12 سؤالاً من المادة</div>
            </div>
            <Button variant="outline" size="sm" onClick={() => startFree(subject)}>ابدأ</Button>
          </Card>
        )}

        {st.total > 0 && (() => {
          const chal = buildStageChallenge(subject);
          const best = getChallengeResult(subject.id);
          const canChallenge = st.allPassed && chal && chal.questions.length >= 4;
          const rapid = buildRapidActivity(subject);
          const match = buildMatchActivity(subject);
          return (
            <>
              <Card variant="default" className="p-4 space-y-3" hover={false}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-content text-sm flex items-center gap-2">
                      <Trophy size={15} className="text-warn" /> تحدي المادة
                      {best && <span className="text-[10px] text-accent font-bold">أُجتيز {best.score}%</span>}
                    </div>
                    <div className="text-[11px] text-content-subtle mt-0.5">
                      {chal ? `${chal.questions.length} سؤالاً مختلطاً · النجاح 80% · بلا قلوب` : 'بانتظار المحتوى'}
                      {!st.allPassed && ' · يُفتح بعد إكمال كل الجلسات'}
                    </div>
                  </div>
                  {canChallenge ? (
                    <Button variant="primary" size="sm" onClick={() => startSession(subject, chal, 'challenge')}>
                      <Play size={14} /> ابدأ
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-content-subtle bg-surface-soft border border-border rounded-lg px-2 py-1">
                      <Lock size={12} /> {st.allPassed ? 'محتوى غير كافٍ' : 'مغلق'}
                    </span>
                  )}
                </div>
                {best && <div className="text-[11px] text-content-subtle">المكافأة تُمنح مرة واحدة عند أول اجتياز.</div>}
              </Card>

              <Card variant="default" className="p-4 space-y-2" hover={false}>
                <div className="font-bold text-content text-sm flex items-center gap-2">
                  <Sparkles size={15} className="text-accent" /> أنشطة سريعة
                </div>
                <div className="text-[11px] text-content-subtle">بدون قلوب وبدون XP — نشاط داخل المادة.</div>
                <div className="flex gap-2 flex-wrap pt-1">
                  <Button variant="outline" size="sm" disabled={!rapid} onClick={() => startActivity(subject, 'rapid')}>
                    <Zap size={14} /> Rapid Fire
                  </Button>
                  <Button variant="outline" size="sm" disabled={!match} onClick={() => startActivity(subject, 'match')}>
                    <Puzzle size={14} /> مطابقة المصطلحات
                  </Button>
                </div>
              </Card>
            </>
          );
        })()}

        {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
      </div>
    );
  }

  /* ── عرض المسار ────────────────────────────────────────────────────────── */
  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12 relative" dir="rtl">
      <div className="pointer-events-none absolute -top-10 right-0 w-64 h-64 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute top-56 -left-10 w-56 h-56 rounded-full bg-accent/10 blur-3xl" />

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-content">{t('learn.title')}</h1>
          <p className="text-sm text-content-muted">{facultyDef.label} · {track.label}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Stat icon={Heart} value={`${progress.hearts}/${maxHearts}`} color="text-danger" />
          <Stat icon={Flame} value={progress.streak.current} color="text-warn" />
          <Stat icon={Gem} value={progress.gems} color="text-accent" />
          <Stat icon={Sparkles} value={progress.xp} color="text-brand" />
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-surface-card border border-border rounded-xl px-3 py-2">
          <span className="text-[11px] font-bold text-brand">مستوى {lvl.level}</span>
          <div className="w-20 h-1.5 bg-surface-soft rounded-full overflow-hidden">
            <motion.div className="h-full bg-brand-gradient" initial={{ width: 0 }} animate={{ width: `${lvl.pct}%` }} />
          </div>
          <span className="text-[10px] text-content-subtle nums">{lvl.toNext} XP</span>
        </div>

        {heartTimer != null && (
          <span className="text-[11px] text-content-subtle inline-flex items-center gap-1">
            <Heart size={12} className="text-danger" /> القلب التالي بعد <span className="nums">{fmtCountdown(heartTimer)}</span>
          </span>
        )}

        <button
          type="button"
          onClick={() => setShowMistakes(true)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-content-muted bg-surface-card border border-border rounded-xl px-3 py-2 hover:border-brand/40 hover:text-brand transition-colors"
        >
          <Bookmark size={13} /> بنك الأخطاء
          <span className="bg-brand/10 text-brand rounded-full px-1.5 nums">{mistakesCount}</span>
        </button>
      </div>

      {isAdmin && (
        <div className="flex gap-2 flex-wrap">
          {FACULTIES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFaculty(f.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${
                faculty === f.id ? 'bg-brand-gradient text-white border-transparent' : 'bg-surface-card text-content-muted border-border hover:border-brand/40'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {tracks.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {tracks.map((tr) => {
            const count = trackSubjectCount(tr);
            const activeTrack = track.id === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => setTrackId(tr.id)}
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors inline-flex items-center gap-2 ${
                  activeTrack ? 'bg-brand/10 text-brand border-brand/30' : 'bg-surface-card text-content-muted border-border hover:border-brand/30'
                }`}
              >
                {tr.label}
                {count > 0 && <span className={`rounded-full px-1.5 text-[10px] nums ${activeTrack ? 'bg-brand/15' : 'bg-surface-soft'}`}>{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      {track.kind === 'years' && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {track.units.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setUnitId(u.id)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors inline-flex items-center gap-2 ${
                unit.id === u.id ? 'bg-brand text-white border-transparent' : 'bg-surface-card text-content-muted border-border hover:border-brand/40'
              }`}
            >
              السنة {u.year}
              <span className={`rounded-full px-1.5 text-[10px] nums ${unit.id === u.id ? 'bg-white/20' : 'bg-surface-soft'}`}>{u.subjects.length}</span>
            </button>
          ))}
        </div>
      )}

      {progress.hearts <= 0 && (
        <div className="bg-danger/10 border border-danger/20 text-danger text-xs rounded-xl p-3 flex items-center gap-2">
          <Heart size={14} className="shrink-0" />
          نفدت قلوبك — تتجدد قلباً كل ساعة، أو اشحنها بالجواهر من الأسفل. التدريب الحر متاح دائماً.
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-content flex items-center gap-2">
              <Layers size={18} className="text-brand" />
              {unit.title}
            </h2>
            <p className="text-xs text-content-subtle">{unit.subtitle}</p>
          </div>
          {unitStats.total > 0 && (
            <div className="text-[11px] text-content-muted nums shrink-0">
              {unitStats.passed}/{unitStats.total} جلسة · {unitStats.pct}%
            </div>
          )}
        </div>

        {unitStats.total > 0 && (
          <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
            <motion.div className="h-full bg-brand-gradient rounded-full" initial={{ width: 0 }} animate={{ width: `${unitStats.pct}%` }} />
          </div>
        )}
      </div>

      {unit.subjects.length === 0 ? (
        <Card variant="default" className="p-8 text-center space-y-3" hover={false}>
          <div className="w-16 h-16 mx-auto rounded-2xl bg-surface-soft border border-border flex items-center justify-center">
            <GraduationCap size={30} className="text-brand" />
          </div>
          <h3 className="font-bold text-content">{unit.year ? `السنة ${unit.year}` : unit.title} جاهزة للبناء</h3>
          <p className="text-xs text-content-muted max-w-md mx-auto leading-relaxed">
            لم تُضف مواد هذه السنة بعد. عبّئ أسماء المواد في قالب المنهاج، ثم استوردها لتظهر هنا تلقائياً كمراحل.
          </p>
          <div className="flex gap-2 justify-center flex-wrap pt-1">
            <a
              href="/curriculum-template.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-brand-hover transition-colors"
            >
              فتح قالب المنهاج
            </a>
            {faculty === 'medicine' && track.kind === 'years' && (
              <Button variant="outline" size="sm" onClick={() => setTrackId('step1')}>جرّب Step 1</Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {unit.subjects.map((s, i) => (
            <SubjectCard key={s.id} subject={s} stats={statsById[s.id]} index={i} onClick={() => setOpenSubjectId(s.id)} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <LeagueCard />
        <HeartsShop />
      </div>
      <DailyQuests />

      {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
    </div>
  );
}

/* ── مكوّنات صغيرة ────────────────────────────────────────────────────────── */
function Stat({ icon: Icon, value, color }) {
  return (
    <motion.div
      key={String(value)}
      initial={{ scale: 1.2 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
      className="flex items-center gap-1 bg-surface-card border border-border rounded-xl px-2.5 py-1.5"
    >
      <Icon size={16} className={color} />
      <AnimatedNumber value={value} className="text-sm font-bold text-content nums" />
    </motion.div>
  );
}

function SubjectCard({ subject, stats, index, onClick }) {
  const sys = getSystem(subject.system);
  const Icon = subject.icon || sys.icon;
  const hasContent = stats.total > 0;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.3) }}
      whileHover={{ y: -2 }}
      className="w-full text-start bg-surface-card border border-border rounded-2xl p-4 flex items-center gap-3 hover:border-brand/40 hover:shadow-md transition-all"
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0"
        style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}
      >
        <Icon size={22} />
      </div>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-content truncate">{subject.ar}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-surface-soft border border-border text-content-subtle">{TYPE_LABELS[subject.type]}</span>
          {stats.partial && hasContent && <span className="text-[10px] text-warn font-semibold">محتوى مبدئي</span>}
        </div>
        <div className="text-[11px] text-content-subtle truncate">{subject.en}</div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-surface-soft rounded-full overflow-hidden">
            <div className="h-full bg-brand-gradient rounded-full" style={{ width: `${stats.pct}%` }} />
          </div>
          <span className="text-[10px] nums text-content-subtle shrink-0">
            {hasContent ? `${stats.passed}/${stats.total}` : 'بانتظار المحتوى'}
          </span>
        </div>
      </div>

      <ChevronLeft size={18} className="text-content-subtle shrink-0" />
    </motion.button>
  );
}
