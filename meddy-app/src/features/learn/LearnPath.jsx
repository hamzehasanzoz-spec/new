import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, Sparkles, Play, Check, Lock, ArrowRight, BookOpen,
  Bookmark, ChevronDown, GraduationCap, Layers, Trophy, Zap, Puzzle, ChevronLeft,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge, ProgressBar,
} from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import {
  FACULTIES, getFaculty, getFacultyTracks, getDefaultTrack, findSubject,
  getPrimer, TYPE_LABELS,
} from '../../content/curriculum';
import { getSystem, facultySlugToKey } from '../../content';
import {
  buildFreeSession, buildStageChallenge, buildRapidActivity, buildMatchActivity,
  subjectProgress, sessionState,
} from './sessions';
import {
  getProgress, getMaxHearts, getLevel, nextHeartIn, getChallengeResult,
} from './progress';
import { fetchCloudProgress, mergeCloudIntoLocal } from './sync';
import SessionPlayer from './SessionPlayer';
import ActivityPlayer from './ActivityPlayer';
import MistakesBank from './MistakesBank';
import { t } from '../../lib/i18n';
import { toast } from '../../lib/toast';

export default function LearnPath({ profile, session }) {
  const isAdmin = profile?.role === 'admin';
  const lockedFaculty = facultySlugToKey(profile?.faculty_slug);

  const [faculty, setFaculty] = useState(lockedFaculty);
  const [trackId, setTrackId] = useState(() => getDefaultTrack(lockedFaculty).id);
  const [unitId, setUnitId] = useState(null);
  const [subjectId, setSubjectId] = useState(null);
  const [active, setActive] = useState(null);
  const [activity, setActivity] = useState(null);
  const [showMistakes, setShowMistakes] = useState(false);
  const [primerOpen, setPrimerOpen] = useState(true);
  const [progress, setProgress] = useState(() => getProgress());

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
    const uid = session?.user?.id;
    if (!uid) return;
    fetchCloudProgress(uid).then((rows) => mergeCloudIntoLocal(rows));
  }, [session]);

  useEffect(() => {
    const tr = getDefaultTrack(faculty);
    setTrackId(tr.id);
    const onlyUnit = tr.units.length === 1 ? tr.units[0] : null;
    setUnitId(onlyUnit && onlyUnit.subjects.length ? onlyUnit.id : null);
    setSubjectId(null);
    setActive(null);
  }, [faculty]);

  useEffect(() => {
    setSubjectId(null);
  }, [trackId]);

  useEffect(() => {
    setPrimerOpen(true);
  }, [subjectId]);

  const tracks = useMemo(() => getFacultyTracks(faculty), [faculty]);
  const track = tracks.find((x) => x.id === trackId) || tracks[0];
  const unit = unitId ? track.units.find((x) => x.id === unitId) : null;
  const subject = subjectId ? findSubject(faculty, subjectId) : null;
  const facultyDef = getFaculty(faculty);

  const maxHearts = getMaxHearts(getLevel(progress.xp));
  const heartTimer = nextHeartIn(progress);
  const mistakesCount = Object.keys(progress.mistakes || {}).length;

  const unitStatsById = useMemo(() => {
    const map = {};
    (unit?.subjects || []).forEach((s) => { map[s.id] = subjectProgress(s, progress.completed); });
    return map;
  }, [unit, progress.completed]);

  const unitStats = useMemo(() => {    let total = 0;
    let passed = 0;
    (unit?.subjects || []).forEach((s) => {
      const st = unitStatsById[s.id];
      if (!st) return;
      total += st.total;
      passed += st.passed;
    });
    return {
      total,
      passed,
      pct: total ? Math.round((passed / total) * 100) : 0,
      subjects: (unit?.subjects || []).length,
      done: (unit?.subjects || []).filter((s) => unitStatsById[s.id]?.allPassed).length,
    };
  }, [unit, unitStatsById]);

  const hasPartial = (unit?.subjects || []).some((s) => unitStatsById[s.id]?.partial);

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

  const openUnit = (u) => {
    setUnitId(u.id);
    setSubjectId(null);
  };

  const backToUnits = () => {
    setUnitId(track.units.length === 1 ? track.units[0].id : null);
    setSubjectId(null);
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

  return (
    <Page>
      {/* شريط علوي سياقي */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-content-muted">
          <button
            type="button"
            onClick={() => { setUnitId(null); setSubjectId(null); }}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-surface-soft ${unit ? 'text-content-muted' : 'font-semibold text-content'}`}
          >
            <Layers size={14} /> مسار التعلّم
          </button>
          {unit && (
            <>
              <ChevronLeft size={13} className="text-content-subtle" />
              <button
                type="button"
                onClick={() => setSubjectId(null)}
                className={`truncate rounded-md px-2 py-1 transition-colors hover:bg-surface-soft ${subject ? 'text-content-muted' : 'font-semibold text-content'}`}
              >
                {unit.title}
              </button>
            </>
          )}
          {subject && (
            <>
              <ChevronLeft size={13} className="text-content-subtle" />
              <span className="truncate font-semibold text-content">{subject.ar}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs">
            <Heart size={13} className="text-danger" />
            <span className="nums font-semibold text-content">{progress.hearts}/{maxHearts}</span>
            {heartTimer != null && <span className="nums text-[11px] text-content-subtle">{Math.ceil(heartTimer / 60)}د</span>}
          </span>
          <button
            type="button"
            onClick={() => setShowMistakes(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
          >
            <Bookmark size={13} /> الأخطاء
            <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">{mistakesCount}</span>
          </button>
        </div>
      </div>

      {/* ── المستوى 1: الوحدات ─────────────────────────────────────────────── */}
      {!unit && (
        <>
          <PageHeader
            title={t('learn.title')}
            description={`${facultyDef.label} — اختر وحدة لتبدأ، ثم مرحلة، ثم جلسة.`}
          />

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              {FACULTIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFaculty(f.id)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                    faculty === f.id ? 'border-brand/30 bg-brand/10 text-brand' : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {tracks.map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => {
                  setTrackId(tr.id);
                  const only = tr.units.length === 1 ? tr.units[0] : null;
                  setUnitId(only && only.subjects.length ? only.id : null);
                }}
                className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                  trackId === tr.id ? 'border-brand/30 bg-brand/10 text-brand' : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                }`}
              >
                {tr.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {track.units.map((u) => {
              const stats = u.subjects.reduce((acc, s) => {
                const st = subjectProgress(s, progress.completed);
                acc.total += st.total;
                acc.passed += st.passed;
                acc.questions += st.questions;
                if (st.allPassed) acc.done += 1;
                return acc;
              }, { total: 0, passed: 0, questions: 0, done: 0 });
              const pct = stats.total ? Math.round((stats.passed / stats.total) * 100) : 0;
              const empty = u.subjects.length === 0;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => openUnit(u)}
                  className="group overflow-hidden rounded-xl border border-border bg-surface-card text-right transition-colors hover:border-brand/30"
                >
                  <div className="h-1.5 w-full bg-brand-gradient opacity-80" />
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold text-content">{u.title}</span>
                          {empty
                            ? <Badge>قيد الإعداد</Badge>
                            : stats.total > 0 && stats.passed >= stats.total
                              ? <Badge tone="success"><Check size={11} /> مكتملة</Badge>
                              : null}
                        </div>
                        <p className="mt-1 text-xs text-content-muted">{u.subtitle}</p>
                      </div>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                        <GraduationCap size={20} />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <ProgressBar value={pct} className="flex-1" />
                      <span className="nums w-9 text-left text-[11px] text-content-muted">{pct}%</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-content-muted">
                      <span className="nums">
                        {stats.done}/{u.subjects.length} مرحلة · {stats.total} جلسة
                      </span>
                      <span className="font-bold text-brand group-hover:underline">استعرض ←</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* ── المستوى 2: مراحل الوحدة ───────────────────────────────────────── */}
      {unit && !subject && (
        <>
          <div className="flex items-center gap-2">
            {track.units.length > 1 && (
              <button
                type="button"
                onClick={backToUnits}
                className="inline-flex items-center gap-1 text-xs font-semibold text-content-muted transition-colors hover:text-brand"
              >
                <ArrowRight size={14} /> كل الوحدات
              </button>
            )}
          </div>

          <div className="relative overflow-hidden rounded-xl border border-border bg-surface-card p-5">
            <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-brand/10 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand">{track.label}</div>
                <h1 className="mt-0.5 text-xl font-bold text-content sm:text-2xl">{unit.title}</h1>
                <p className="mt-1 text-sm text-content-muted">{unit.subtitle}</p>
              </div>
              <div className="text-left">
                <div className="nums text-2xl font-bold text-content">{unitStats.pct}%</div>
                <div className="text-[11px] text-content-muted">{unitStats.done}/{unitStats.subjects} مرحلة مكتملة</div>
              </div>
            </div>
            <ProgressBar value={unitStats.pct} className="relative mt-4" />
            {hasPartial && (
              <p className="relative mt-2 text-[11px] text-warn">
                بعض المراحل تحتوي محتوى مبدئياً — تكتمل الجلسات تلقائياً عند إضافة الأسئلة.
              </p>
            )}
          </div>

          {unit.subjects.length === 0 ? (
            <Panel className="p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-soft">
                <GraduationCap size={24} className="text-brand" />
              </div>
              <h3 className="mt-3 font-bold text-content">{unit.year ? `السنة ${unit.year}` : unit.title} جاهزة للبناء</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-content-muted">
                لم تُضف مواد هذه السنة بعد. عبّئ أسماء المواد في قالب المنهاج ثم استوردها لتظهر هنا كمراحل.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <a href="/curriculum-template.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-hover">
                  فتح قالب المنهاج
                </a>
                {faculty === 'medicine' && (
                  <Button variant="outline" size="sm" onClick={() => setTrackId('step1')}>جرّب Step 1</Button>
                )}
              </div>
            </Panel>
          ) : (
            <section className="space-y-2">
              <SectionHeader
                title="المراحل"
                description={`${unit.subjects.length} مادة — اضغط مادة لعرض جلساتها.`}
              />
              <Panel className="divide-y divide-border overflow-hidden">
                {unit.subjects.map((s) => {
                  const st = unitStatsById[s.id] || subjectProgress(s, progress.completed);
                  const sys = getSystem(s.system);
                  const Icon = s.icon || sys.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSubjectId(s.id)}
                      className="group flex w-full items-center gap-3 px-4 py-3.5 text-right transition-colors hover:bg-surface-soft/60"
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                        style={{ background: `${sys.color}14`, color: sys.color }}
                      >
                        {st.allPassed ? <Check size={18} strokeWidth={3} /> : <Icon size={19} />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-content">{s.ar}</span>
                          {st.allPassed && <Badge tone="success"><Check size={10} /> مكتملة</Badge>}
                          {st.total === 0 && <Badge>قيد الإعداد</Badge>}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-content-muted">
                          <span className="truncate">{s.en}</span>
                          <span className="text-content-subtle">·</span>
                          <span className="nums shrink-0">{st.passed}/{st.total} جلسة</span>
                          {st.questions > 0 && (
                            <>
                              <span className="text-content-subtle">·</span>
                              <span className="nums shrink-0">{st.questions} سؤال</span>
                            </>
                          )}
                        </div>
                        {st.total > 0 && <ProgressBar value={st.pct} className="mt-2 max-w-[240px]" />}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="nums text-xs font-semibold text-content-muted">{st.pct}%</span>
                        <ChevronLeft size={16} className="text-content-subtle transition-transform group-hover:-translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </Panel>
            </section>
          )}
        </>
      )}

      {/* ── المستوى 3: جلسات المادة ───────────────────────────────────────── */}
      {subject && (() => {
        const st = subjectProgress(subject, progress.completed);
        const sys = getSystem(subject.system);
        const Icon = subject.icon || sys.icon;
        const primer = getPrimer(subject);
        const chal = buildStageChallenge(subject);
        const best = getChallengeResult(subject.id);
        const canChallenge = st.allPassed && chal && chal.questions.length >= 4;
        const rapid = buildRapidActivity(subject);
        const match = buildMatchActivity(subject);

        return (
          <>
            <button
              type="button"
              onClick={() => setSubjectId(null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-content-muted transition-colors hover:text-brand"
            >
              <ArrowRight size={14} /> كل المراحل
            </button>

            <div className="relative overflow-hidden rounded-xl border border-border bg-surface-card p-5">
              <div
                className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full opacity-20 blur-3xl"
                style={{ background: sys.color }}
              />
              <div className="relative flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}>
                  <Icon size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg font-bold text-content sm:text-xl">{subject.ar}</h1>
                    <Badge>{TYPE_LABELS[subject.type]}</Badge>
                    {st.allPassed && <Badge tone="success"><Check size={11} /> مكتملة</Badge>}
                  </div>
                  <p className="text-xs text-content-subtle">{subject.en}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <ProgressBar value={st.pct} className="flex-1" />
                    <span className="nums text-[11px] text-content-muted">{st.passed}/{st.total || 0}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-content-muted">
                    <span className="inline-flex items-center gap-1"><BookOpen size={12} /> {st.questions} سؤال</span>
                    <span className="inline-flex items-center gap-1"><Layers size={12} /> {st.total} جلسة</span>
                    <span className="inline-flex items-center gap-1"><Heart size={12} className="text-danger" /> النجاح 60%</span>
                  </div>
                </div>
              </div>
            </div>

            <Panel className="p-4">
              <button type="button" onClick={() => setPrimerOpen((v) => !v)} className="flex w-full items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-bold text-content">
                  <BookOpen size={16} className="text-brand" /> تهيئة المادة
                </span>
                <ChevronDown size={16} className={`text-content-subtle transition-transform ${primerOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>
                {primerOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 pt-3">
                      <p className="text-sm leading-relaxed text-content-muted">{primer.intro}</p>
                      {primer.topics.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {primer.topics.map((tp) => (
                            <span key={tp} className="rounded-md bg-brand/10 px-2 py-1 text-[11px] font-semibold text-brand">{tp}</span>
                          ))}
                        </div>
                      )}
                      <p className="border-t border-border pt-2 text-[11px] text-content-subtle">{primer.tip}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Panel>

            {st.total === 0 ? (
              <Panel className="p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-soft">
                  <BookOpen size={22} className="text-content-subtle" />
                </div>
                <h3 className="mt-3 font-bold text-content">هذه المادة بانتظار المحتوى</h3>
                <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-content-muted">
                  الهيكل جاهز لكن لم تُضف أسئلة بعد. تُضاف من لوحة الإدارة ثم تتحول تلقائياً إلى جلسات من 8–12 سؤالاً.
                </p>
              </Panel>
            ) : (
              <section className="space-y-2">
                <SectionHeader
                  title="الجلسات"
                  description={`${st.total} جلسة · ${st.questions} سؤال — أكمل الجلسات بالترتيب.`}
                />
                <Panel className="overflow-hidden">
                  {st.sessions.map((sess, idx) => {
                    const state = sessionState(st.sessions, progress.completed, idx);
                    const entry = progress.completed[sess.id];
                    const current = state === 'current';
                    const done = state === 'done';
                    const locked = state === 'locked';
                    return (
                      <div
                        key={sess.id}
                        className={`flex items-center gap-3 border-b border-border px-4 py-3 last:border-0 ${current ? 'bg-brand/[0.04]' : ''}`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            done ? 'bg-accent text-white'
                              : current ? 'bg-brand text-white'
                                : 'bg-surface-soft text-content-subtle'
                          }`}
                        >
                          {done ? <Check size={15} strokeWidth={3} />
                            : locked ? <Lock size={13} />
                              : <span className="nums">{idx + 1}</span>}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`truncate text-sm font-semibold ${locked ? 'text-content-muted' : 'text-content'}`}>
                              {sess.title}
                            </span>
                            {current && <Badge tone="brand">التالي</Badge>}
                            {done && entry?.score != null && <Badge tone="success">{entry.score}%</Badge>}
                          </div>
                          <div className="text-[11px] text-content-muted">
                            <span className="nums">{sess.questions.length}</span> أسئلة
                            {done ? ' · مكتملة' : locked ? ' · أكمل الجلسة السابقة' : ' · النجاح 60%'}
                          </div>
                        </div>

                        {done ? (
                          <Button variant="ghost" size="sm" onClick={() => startSession(subject, sess)}>
                            إعادة
                          </Button>
                        ) : locked ? (
                          <span className="shrink-0 text-[11px] text-content-subtle">مغلق</span>
                        ) : (
                          <Button variant={current ? 'primary' : 'outline'} size="sm" onClick={() => startSession(subject, sess)}>
                            <Play size={12} /> {current ? 'ابدأ' : 'مراجعة'}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </Panel>
              </section>
            )}

            {st.total > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Panel className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <div className="text-sm font-bold text-content">تدريب حر</div>
                    <div className="text-[11px] text-content-muted">بدون قلوب وبدون XP</div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => startFree(subject)}>ابدأ</Button>
                </Panel>

                <Panel className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-content">
                      <Trophy size={14} className="text-warn" /> تحدي المادة
                    </div>
                    <div className="text-[11px] text-content-muted">
                      {chal ? `${chal.questions.length} سؤالاً · النجاح 80%` : 'بانتظار المحتوى'}
                      {best && <span className="text-accent"> · {best.score}%</span>}
                    </div>
                  </div>
                  {canChallenge ? (
                    <Button variant="primary" size="sm" onClick={() => startSession(subject, chal, 'challenge')}>
                      <Play size={13} /> ابدأ
                    </Button>
                  ) : (
                    <Badge tone="neutral"><Lock size={11} /> {st.allPassed ? 'محتوى غير كافٍ' : 'مغلق'}</Badge>
                  )}
                </Panel>

                <Panel className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-content">
                      <Sparkles size={14} className="text-accent" /> أنشطة سريعة
                    </div>
                    <div className="text-[11px] text-content-muted">بدون قلوب وبدون XP</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!rapid}
                      onClick={() => startActivity(subject, 'rapid')}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-[11px] font-bold text-content-muted transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-40"
                    >
                      <Zap size={12} /> سريع
                    </button>
                    <button
                      type="button"
                      disabled={!match}
                      onClick={() => startActivity(subject, 'match')}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-[11px] font-bold text-content-muted transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-40"
                    >
                      <Puzzle size={12} /> مطابقة
                    </button>
                  </div>
                </Panel>
              </div>
            )}
          </>
        );
      })()}

      {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
    </Page>
  );
}
