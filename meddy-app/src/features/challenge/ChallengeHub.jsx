import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy, Sparkles, CalendarDays, Play, Check, Lock,
  Zap, Puzzle, BookOpen, Flame, Heart, Target, ChevronDown,
  RotateCcw, AlertCircle,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge, ProgressBar, StatStrip,
} from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { getFacultyTracks } from '../../content/curriculum';
import { getSystem, facultySlugToKey } from '../../content';
import {
  buildDailyChallenge, buildFreeSession, buildStageChallenge,
  buildRapidActivity, buildMatchActivity, subjectProgress,
} from '../learn/sessions';
import {
  getProgress, getDailyChallengeResult, getChallengeResult, getSubjectAccuracy,
} from '../learn/progress';
import SessionPlayer from '../learn/SessionPlayer';
import ActivityPlayer from '../learn/ActivityPlayer';
import ShowMore from '../../components/ui/ShowMore';
import { buildReviewSession, getReviewCards } from '../learn/srs';
import { buildReviewQueue } from '../learn/insights';
import { toast } from '../../lib/toast';
import { requestAskCoach } from '../../lib/askCoach';

export default function ChallengeHub({ profile, session, switchTab }) {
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

  if (active) {
    return (
      <SessionPlayer
        key={`${active.mode}:${active.session?.id || 'session'}`}
        subject={active.subject}
        session={active.session}
        mode={active.mode}
        userId={session?.user?.id}
        onBack={() => setActive(null)}
        onReviewWrong={(wrong) => setActive((cur) => ({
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
        }))}
        onActivity={active.subject ? (type) => startActivity(active.subject, type) : undefined}
        onAsk={switchTab ? (q) => {
          if (requestAskCoach({ question: q, subject: active.subject })) switchTab('chat');
        } : undefined}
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

  const challengeCount = Object.keys(progress.challenges || {}).length;

  return (
    <Page>
      <PageHeader
        icon={Zap}
        title="تدرّب"
        description="راجع ما نسيت، وثبّت ما تعلمت."
        actions={(
          <StatStrip
            items={[
              { id: 'xp', icon: Sparkles, value: progress.xp, label: 'XP', tone: 'text-brand' },
              { id: 'ch', icon: Trophy, value: challengeCount, label: 'تحدٍ', tone: 'text-warn' },
              { id: 'hearts', icon: Heart, value: progress.hearts, label: 'قلب', tone: 'text-danger' },
            ]}
          />
        )}
      />

      {/* ── مراجعة اليوم — الإجراء الأساسي ────────────────────────────────── */}
      <Panel className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${reviewDue > 0 ? 'bg-brand text-white' : 'border border-border bg-surface-soft text-content-subtle'}`}>
              <RotateCcw size={21} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-content">مراجعة اليوم</h2>
                {reviewDue > 0 ? (
                  <Badge tone="warn"><AlertCircle size={12} /> {reviewDue} مستحق</Badge>
                ) : (
                  <Badge tone="success"><Check size={12} /> لا شيء مستحق</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-content-muted">
                {reviewDue > 0
                  ? 'أسئلة أخطأت فيها سابقاً · بلا قلوب · XP مرة يومياً'
                  : 'عد غداً — أو راجع بنك أخطائك الآن.'}
              </p>
            </div>
          </div>
          {reviewDue > 0 ? (
            <Button variant="primary" size="sm" onClick={startReview}>
              <Play size={15} /> ابدأ المراجعة
            </Button>
          ) : (
            switchTab && (
              <Button variant="outline" size="sm" onClick={() => switchTab('bank')}>
                <BookOpen size={15} /> بنك الأخطاء
              </Button>
            )
          )}
        </div>

        {/* ── طابور المراجعة: لماذا هذه الأسئلة ومتى تعود ─────────────────── */}
        {reviewQueue.total > 0 && (
          <div className="relative mt-4 border-t border-border/70 pt-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-content-muted">
              <span>
                مستحق الآن <span className="nums font-semibold text-content">{reviewQueue.dueNow}</span>
              </span>
              {reviewQueue.overdue > 0 && (
                <span className="text-danger-ink">
                  متأخر <span className="nums font-semibold">{reviewQueue.overdue}</span>
                </span>
              )}
              <span>
                جديدة <span className="nums font-semibold text-content">{reviewQueue.maturity.fresh}</span>
              </span>
              <span>
                قيد التعلّم <span className="nums font-semibold text-content">{reviewQueue.maturity.learning}</span>
              </span>
              <span>
                راسخة <span className="nums font-semibold text-content">{reviewQueue.maturity.mature}</span>
              </span>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-content-subtle">
              لماذا هذه الأسئلة؟ كل سؤال تخطئ فيه يعود بعد 10 دقائق ثم يوماً فـ 3 و7 و16 و35 و70 يوماً — كلما تذكّرته طال الفاصل.
              {reviewQueue.nextDue !== null && reviewQueue.dueNow === 0 && (
                <>
                  {' '}القادمة بعد{' '}
                  <span className="nums">
                    {Math.max(1, Math.round((reviewQueue.nextDue - Date.now()) / 3600000))} ساعة
                  </span>.
                </>
              )}
            </p>

            <ol className="mt-3 flex items-end gap-1" aria-label="الأسئلة المستحقة خلال الأيام السبعة القادمة">
              {reviewQueue.days.map((day, i) => {
                const maxDue = Math.max(1, ...reviewQueue.days.map((d) => d.due));
                const branch = day.due ? Math.max(6, Math.round((day.due / maxDue) * 28)) : 2;
                const label = i === 0 ? 'اليوم' : i === 1 ? 'غداً' : `بعد ${i} أيام`;
                return (
                  <li key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span
                      aria-hidden="true"
                      className={`w-full max-w-[18px] rounded-sm ${day.due ? 'bg-brand' : 'bg-surface-soft'}`}
                      style={{ height: `${branch}px` }}
                    />
                    <span className="w-full truncate text-center text-[9px] text-content-subtle" aria-hidden="true">
                      {i === 0 ? 'اليوم' : i === 1 ? 'غداً' : `+${i}`}
                    </span>
                    <span className="sr-only">{label}: {day.due} سؤال</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </Panel>

      {/* ── نقاط ضعفك ─────────────────────────────────────────────────────── */}
      {weakSubjects.length > 0 && (
        <Panel className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-warn">
              <Target size={13} /> نقاط ضعفك
            </div>
            <span className="text-[11px] text-content-subtle">حسب جلساتك السابقة</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {weakSubjects.map(({ subject, accuracy, count }) => (
              <div
                key={subject.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface-soft/60 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-content">{subject.ar}</p>
                  <p className="text-[11px] text-content-subtle">
                    دقة <span className="nums font-semibold text-warn">{accuracy}%</span>
                    <span> · {count} جلسة</span>
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => startFree(subject)}>
                  <Play size={13} /> تدرّب
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* ── التحدي اليومي ─────────────────────────────────────────────────── */}
      <Panel className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white">
              <CalendarDays size={21} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-content">التحدي اليومي</h2>
                {dailyDone ? <Badge tone="success"><Check size={12} /> لُعب اليوم</Badge> : <Badge tone="warn"><Flame size={12} /> متاح الآن</Badge>}
              </div>
              <p className="mt-1 text-sm text-content-muted">
                {dailySession
                  ? `${dailySession.questions.length} أسئلة مختلطة · مرة واحدة يومياً · بدون قلوب`
                  : 'يُفتح قريباً'}
              </p>
              {dailyDone && (
                <p className="mt-1 text-xs text-content-muted">
                  نتيجتك اليوم <span className="nums font-semibold text-content">{dailyDone.score}%</span>
                  {dailyDone.xp > 0 && <span className="text-accent"> · +{dailyDone.xp} XP</span>}
                  <span className="text-content-subtle"> · عد غداً لتحدٍ جديد</span>
                </p>
              )}
            </div>
          </div>
          {!dailyDone && (
            <Button variant="primary" size="sm" onClick={startDaily} disabled={!dailySession}>
              <Play size={15} /> ابدأ التحدي
            </Button>
          )}
        </div>
      </Panel>

      {/* ── اختيار المسار ─────────────────────────────────────────────────── */}
      {selectableTracks.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {selectableTracks.map((tr) => {
            const count = tr.units.reduce((a, u) => a + (u.subjects || []).length, 0);
            const on = activeTrack?.id === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => { setTrackId(tr.id); setPracticeId(null); setShowAllSubjects(false); }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                  on
                    ? 'border-brand/30 bg-brand/10 text-brand'
                    : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                }`}
              >
                {tr.label}
                <span className={`nums rounded px-1.5 text-[10px] ${on ? 'bg-brand/15' : 'bg-surface-soft'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── تحديات المواد ─────────────────────────────────────────────────── */}
      <section className="space-y-3">
        <SectionHeader
          icon={Target}
          title="تحديات المواد"
          description="تفتح بعد إكمال الجلسات · 20 سؤالاً · النجاح 80%"
        />

        {subjects.length === 0 ? (
          <EmptyState
            variant="compact"
            icon={BookOpen}
            title="لا توجد مواد متاحة لهذه السنة حالياً"
            description="جرّب سنة أخرى أو افتح مسار التعلّم لاختيار مادة."
            actionLabel={switchTab ? 'فتح مسار التعلّم' : undefined}
            onAction={switchTab ? () => switchTab('learn') : undefined}
          />
        ) : (
          <Panel className="divide-y divide-border overflow-hidden">
            {visibleSubjects.map((subj) => {
              const st = subjectProgress(subj, progress.completed);
              const best = getChallengeResult(subj.id);
              const unlocked = st.allPassed && st.questions >= 4;
              const sys = getSystem(subj.system);
              const Icon = subj.icon || sys.icon;
              return (
                <div key={subj.id} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-soft/50">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}
                  >
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-content">{subj.ar}</span>
                      {best && <Badge tone="success"><Check size={11} /> {best.score}%</Badge>}
                    </div>
                    <div className="mt-0.5 text-xs text-content-muted">
                      {st.passed}/{st.total} جلسة · {st.questions} سؤال
                      {!st.allPassed && <span className="text-content-subtle"> · أكمل الجلسات</span>}
                    </div>
                  </div>

                  <div className="hidden w-28 shrink-0 items-center gap-2 sm:flex">
                    <ProgressBar value={st.pct} className="flex-1" />
                    <span className="nums w-9 text-left text-[11px] text-content-muted">{st.pct}%</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startFree(subj)}
                      className="hidden rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-bold text-content-muted transition-colors hover:border-brand/40 hover:text-brand sm:inline-flex"
                    >
                      تدريب
                    </button>
                    {unlocked ? (
                      <Button variant="primary" size="sm" onClick={() => startChallenge(subj)}>
                        <Play size={13} /> ابدأ
                      </Button>
                    ) : (
                      <Badge tone="neutral">
                        <Lock size={11} /> {st.allPassed ? 'يُفتح قريباً' : 'مغلق'}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </Panel>
        )}
        {hiddenSubjects > 0 || showAllSubjects ? (
          <ShowMore
            hiddenCount={hiddenSubjects}
            expanded={showAllSubjects}
            onToggle={() => setShowAllSubjects((v) => !v)}
          />
        ) : null}
      </section>

      {/* ── تدريب حر وأنشطة ───────────────────────────────────────────────── */}
      {subjects.length > 0 && practiceSubject && (
        <section className="space-y-3">
          <SectionHeader
            icon={Zap}
            title="تدريب حر وأنشطة"
            description="بدون قلوب — اختر مادة ثم ابدأ."
          />
          <Panel className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <label className="flex min-w-0 flex-1 items-center gap-2">
                <span className="shrink-0 text-xs font-semibold text-content-muted">المادة</span>
                <div className="relative min-w-0 flex-1 lg:max-w-xs">
                  <select
                    value={practiceSubject.id}
                    onChange={(e) => setPracticeId(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-border bg-surface-soft px-3 py-2 pl-8 text-sm text-content"
                  >
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
                  </select>
                  <ChevronDown size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-content-subtle" />
                </div>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => startFree(practiceSubject)}>
                  <BookOpen size={14} /> تدريب حر
                </Button>
                <Button variant="outline" size="sm" disabled={!buildRapidActivity(practiceSubject)} onClick={() => startActivity(practiceSubject, 'rapid')}>
                  <Zap size={14} /> سرعة
                </Button>
                <Button variant="outline" size="sm" disabled={!buildMatchActivity(practiceSubject)} onClick={() => startActivity(practiceSubject, 'match')}>
                  <Puzzle size={14} /> مطابقة
                </Button>
              </div>
            </div>
          </Panel>
        </section>
      )}
    </Page>
  );
}
