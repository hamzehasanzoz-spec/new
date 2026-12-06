import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Bookmark } from 'lucide-react';
import {
  Page, PageHeader, Badge,
} from '../../components/ui/Page';
import SegmentedTabs from '../../components/ui/SegmentedTabs';
import {
  FACULTIES, getFaculty, getFacultyTracks, getDefaultTrack, findSubject,
} from '../../content/curriculum';
import { facultySlugToKey } from '../../content';
import {
  buildFreeSession, buildRapidActivity, buildMatchActivity,
} from './sessions';
import {
  getProgress, getMaxHearts, getLevel, nextHeartIn,
} from './progress';
import { fetchCloudProgress, mergeCloudIntoLocal } from './sync';
import SessionPlayer from './SessionPlayer';
import ActivityPlayer from './ActivityPlayer';
import MistakesBank from './MistakesBank';
import UnitCarousel from './UnitCarousel';
import UnitPath from './UnitPath';
import StageScreen from './StageScreen';
import StreakCard from '../../components/StreakCard';
import { t } from '../../lib/i18n';
import { toast } from '../../lib/toast';

/**
 * LearnPath — موجّه مستويات المسار:
 *   L0 UnitCarousel (سحب أفقي للوحدات)
 *   L1 UnitPath     (مسار متعرّج للمراحل)
 *   L2 StageScreen  (جلسات المرحلة)
 *   L3 SessionPlayer / ActivityPlayer
 */
export default function LearnPath({ profile, session }) {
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
    const uid = session?.user?.id;
    if (!uid) return;
    fetchCloudProgress(uid).then((rows) => mergeCloudIntoLocal(rows));
  }, [session]);

  /* ── تغيير الكلية: إعادة ضبط المسار والوحدة ──────────────────────────── */
  useEffect(() => {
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
  const heartTimer = nextHeartIn(progress);
  const mistakesCount = Object.keys(progress.mistakes || {}).length;

  /* ── الأدوات ────────────────────────────────────────────────────────── */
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
    if (!s) return toast.info('لا يوجد محتوى كافٍ لهذه المادة بعد');
    startSession(subj, s, 'free');
  };

  const startActivity = (subj, type) => {
    const data = type === 'rapid' ? buildRapidActivity(subj) : buildMatchActivity(subj);
    if (!data) return toast.info('لا يوجد محتوى كافٍ لهذا النشاط بعد');
    setActivity({ subject: subj, data });
  };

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
        subject={active.subject}
        session={active.session}
        mode={active.mode}
        userId={session?.user?.id}
        onBack={() => setActive(null)}
        onActivity={(type) => startActivity(active.subject, type)}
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
  return (
    <Page>
      {/* شريط الحالة العلوي */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-content-muted">
          <span className="font-semibold text-content">{t('learn.title')}</span>
          {unit && (
            <>
              <span className="text-content-subtle">/</span>
              <span className="truncate">{unit.title}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <StreakCard userId={session?.user?.id} />
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs">
            <Heart size={13} className="text-danger" />
            <span className="nums font-semibold text-content">
              {progress.hearts}/{maxHearts}
            </span>
            {heartTimer != null && (
              <span className="nums text-[11px] text-content-subtle">
                {Math.ceil(heartTimer / 60)}د
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => setShowMistakes(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
          >
            <Bookmark size={13} /> الأخطاء
            <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">
              {mistakesCount}
            </span>
          </button>
        </div>
      </div>

      {/* L0: اختيار الوحدة بالسحب الأفقي */}
      {!unit && (
        <>
          <PageHeader
            title={t('learn.title')}
            description={`${facultyDef.label} — اسحب يميناً أو يساراً لاختيار الوحدة، ثم مرحلة، ثم جلسة.`}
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedTabs
              items={tracks.map((tr) => ({ id: tr.id, label: tr.label }))}
              value={trackId}
              onChange={setTrackId}
              idBase="track"
            />
            <Badge tone="neutral">
              <span className="nums">{track.units.length}</span> وحدة
            </Badge>
          </div>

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

          <p className="text-center text-[11px] text-content-subtle">
            تلميح: استخدم الأسهم ← → للتنقّل بين الوحدات.
          </p>
        </>
      )}

      {/* L1: داخل الوحدة — المسار المتعرّج */}
      {unit && (
        <UnitPath
          unit={unit}
          completed={progress.completed}
          onBack={() => {
            setUnitId(null);
            setSubjectId(null);
          }}
          onOpenStage={(subj) => setSubjectId(subj.id)}
        />
      )}

      {showMistakes && <MistakesBank onClose={() => setShowMistakes(false)} />}
    </Page>
  );
}