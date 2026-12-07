import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame, Heart, Sparkles, Trophy, BookOpen, ArrowLeft, Play,
  FolderOpen, MessageSquare, AlertCircle, Star, AlertTriangle, Library, TrendingUp,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge, ProgressBar,
} from './ui/Page';
import Button from './ui/Button';
import AnimatedNumber from './ui/AnimatedNumber';
import EmptyState from './ui/EmptyState';
import { getDashboardStats } from '../lib/dashboardStats';
import StreakCard from './StreakCard';
import { facultySlugToKey } from '../content';
import {
  getFaculty, getDefaultTrack, getFacultyTracks,
} from '../content/curriculum';
import { subjectProgress, sessionState, buildDailyChallenge } from '../features/learn/sessions';
import {
  getProgress, getMaxHearts, getLevel, levelInfo, nextHeartIn,
  getDailyChallengeResult,
} from '../features/learn/progress';
import { LeagueCard, DailyQuests, HeartsShop, StreakFreezeShop } from '../features/learn/Gamification';

export default function Dashboard({ profile, session, switchTab }) {
  const [cloud, setCloud] = useState(null);
  const [cloudError, setCloudError] = useState(false);
  const [progress, setProgress] = useState(() => getProgress());

  useEffect(() => {
    const onChange = () => setProgress(getProgress());
    window.addEventListener('meddy-progress-change', onChange);
    return () => window.removeEventListener('meddy-progress-change', onChange);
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
  const maxHearts = getMaxHearts(getLevel(progress.xp));
  const lvl = levelInfo(progress.xp);
  const heartTimer = nextHeartIn(progress);
  const mistakesCount = Object.keys(progress.mistakes || {}).length;

  /* ── التالي في المسار ───────────────────────────────────────────────────── */
  const nextUp = useMemo(() => {
    const tracks = getFacultyTracks(faculty);
    const track = getDefaultTrack(faculty);
    for (const tr of tracks) {
      for (const unit of tr.units) {
        for (const subject of unit.subjects || []) {
          const st = subjectProgress(subject, progress.completed);
          if (!st.total || st.allPassed) continue;
          const idx = st.sessions.findIndex((_, i) => sessionState(st.sessions, progress.completed, i) === 'current');
          const session = idx >= 0 ? st.sessions[idx] : st.sessions[0];
          return {
            track, unit, subject, session, st,
            label: unit.year ? `السنة ${unit.year}` : track.label,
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

  const subjectCounts = {};
  (cloud?.wrongAnswers || []).forEach((w) => {
    const s = w.subject || 'غير محدد';
    subjectCounts[s] = (subjectCounts[s] || 0) + 1;
  });
  const topSubjects = Object.entries(subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxCount = Math.max(...topSubjects.map(([, c]) => c), 1);

  return (
    <Page width="wide">
      <PageHeader
        title={`أهلاً ${profile?.full_name?.split(' ')[0] || 'بك'}`}
        description={`${facultyDef.label} — هذه لوحتك الرئيسية: تابع تقدّمك، أكمل جلستك التالية، أو ابدأ تحدي اليوم.`}
        actions={(
          <div className="flex items-center gap-2">
            <Badge tone="brand"><Sparkles size={12} /> المستوى {lvl.level}</Badge>
            <StreakCard userId={session?.user?.id} />
          </div>
        )}
      />

      {/* شريط التقدّم */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Sparkles} label="نقاط الخبرة" value={progress.xp} tone="text-brand" />
        <StatTile icon={Heart} label="القلوب" value={`${progress.hearts}/${maxHearts}`} tone="text-danger" hint={heartTimer != null ? `التالي بعد ${Math.ceil(heartTimer / 60)}د` : null} />
        <StatTile icon={Flame} label="سلسلة الأيام" value={progress.streak?.current || 0} tone="text-warn" />
        <StatTile icon={AlertCircle} label="بنك الأخطاء" value={mistakesCount} tone="text-accent" />
      </div>

      {/* متابعة + تحدي اليوم */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel className="relative overflow-hidden p-5 lg:col-span-2">
          <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand">
              <BookOpen size={13} /> تابع من حيث توقفت
            </div>
            {nextUp ? (
              <>
                <h2 className="mt-2 text-lg font-bold text-content">{nextUp.subject.ar}</h2>
                <p className="mt-0.5 text-xs text-content-muted">
                  {nextUp.label} · {nextUp.session?.title || 'الجلسة الأولى'} · {nextUp.st.passed}/{nextUp.st.total} جلسة مكتملة
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <ProgressBar value={nextUp.st.pct} className="flex-1" />
                  <span className="nums text-[11px] text-content-muted">{nextUp.st.pct}%</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button variant="primary" size="sm" onClick={() => switchTab?.('learn')}>
                    <Play size={14} /> متابعة التعلّم
                  </Button>
                  <span className="text-[11px] text-content-subtle">
                    {nextUp.st.questions} سؤال · النجاح 60%
                  </span>
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-2 text-lg font-bold text-content">ابدأ مسارك الدراسي</h2>
                <p className="mt-0.5 text-sm text-content-muted">
                  لم تبدأ أي جلسة بعد. اختر وحدة ثم مرحلة وابدأ أول جلسة.
                </p>
                <Button variant="primary" size="sm" className="mt-4" onClick={() => switchTab?.('learn')}>
                  <ArrowLeft size={14} /> فتح مسار التعلّم
                </Button>
              </>
            )}
          </div>
        </Panel>

        <Panel className="flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-warn">
              <Trophy size={13} /> تحدي اليوم
            </div>
            {dailyDone ? (
              <>
                <div className="mt-2 text-2xl font-bold text-content nums">{dailyDone.score}%</div>
                <p className="mt-1 text-xs text-content-muted">
                  أكملت تحدي اليوم{dailyDone.xp > 0 ? ` · +${dailyDone.xp} XP` : ''}. عد غداً لتحدٍ جديد.
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-2 text-lg font-bold text-content">10 أسئلة مختلطة</h2>
                <p className="mt-1 text-xs text-content-muted">
                  مرة واحدة يومياً · بدون قلوب · {dailySession ? `${dailySession.questions.length} أسئلة متاحة` : 'بانتظار المحتوى'}
                </p>
              </>
            )}
          </div>
          <Button
            variant={dailyDone ? 'outline' : 'primary'}
            size="sm"
            className="mt-4 w-full"
            onClick={() => switchTab?.('challenge')}
          >
            {dailyDone ? <Trophy size={14} /> : <Play size={14} />} {dailyDone ? 'عرض التحديات' : 'ابدأ التحدي'}
          </Button>
        </Panel>
      </div>

      {/* التقدّم اليومي */}
      <section className="space-y-3">
        <SectionHeader title="التقدّم اليومي" description="المهام اليومية والدوري — تُحدَّث تلقائياً." />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <LeagueCard />
          <DailyQuests />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <HeartsShop />
          <StreakFreezeShop />
        </div>
      </section>

      {/* النشاط السحابي */}
      {cloud && (
        <section className="space-y-3">
          <SectionHeader title="نشاطك" description="ملخص من حسابك ومكتبتك." />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile icon={FolderOpen} label="ملف مرفوع" value={cloud.documentsCount || 0} tone="text-brand" />
            <StatTile icon={MessageSquare} label="محادثة" value={cloud.conversationsCount || 0} tone="text-accent" />
            <StatTile icon={AlertCircle} label="للمراجعة" value={cloud.wrongAnswersCount || 0} tone="text-danger" />
            <StatTile icon={BookOpen} label="رسالة" value={cloud.messagesCount || 0} tone="text-info" />
          </div>
        </section>
      )}

      {cloudError && (
        <p className="text-center text-[11px] text-content-subtle">
          تعذّر تحميل النشاط السحابي الآن — تبقى بيانات التعلّم محفوظة على جهازك.
        </p>
      )}

      {/* نظرة أكاديمية */}
      <section className="space-y-3">
        <SectionHeader title="نظرة أكاديمية" description="حالة موادك المسجّلة." />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <MiniStat icon={Star} tone="text-accent" label="مواد ممتازة" value={Object.values(profile?.subject_levels || {}).filter((l) => l === 'ممتاز').length} hint="أتقنتها بنجاح" />
          <MiniStat icon={AlertTriangle} tone="text-danger" label="مواد ضعيفة" value={Object.values(profile?.subject_levels || {}).filter((l) => l === 'ضعيف').length} hint="تحتاج مراجعة" />
          <MiniStat icon={Library} tone="text-brand" label="مواد مسجلة" value={profile?.target_subjects?.length || 0} hint="في النظام" />
        </div>
      </section>

      {/* أكثر المواد مراجعة */}
      <Panel className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-content">
            <TrendingUp size={17} className="text-brand" /> أكثر المواد التي تحتاج مراجعة
          </h2>
        </div>
        {topSubjects.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Library}
              title="لا توجد أخطاء محفوظة بعد"
              description="استمر في الجلسات لترى أخطاءك هنا وتراجعها لاحقاً."
              actionLabel="ابدأ جلسة"
              onAction={() => switchTab?.('learn')}
              className="mx-auto max-w-md"
              imageSize={56}
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {topSubjects.map(([subject, count]) => (
              <div key={subject}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-content">{subject}</span>
                  <span className="nums font-semibold text-danger">{count} خطأ</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-soft">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-400"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </Page>
  );
}

function StatTile({ icon: Icon, label, value, tone = 'text-content', hint }) {
  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-content-muted">{label}</span>
        <Icon size={16} className={tone} />
      </div>
      <div className={`mt-1 text-2xl font-bold nums ${tone}`}>
        <AnimatedNumber value={value} />
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-content-subtle">{hint}</div>}
    </Panel>
  );
}

function MiniStat({ icon: Icon, label, value, hint, tone }) {
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-content">
        <Icon size={16} className={tone} /> {label}
      </div>
      <div className="mt-2 text-2xl font-bold text-content nums">{value}</div>
      <div className="text-[11px] text-content-muted">{hint}</div>
    </Panel>
  );
}
