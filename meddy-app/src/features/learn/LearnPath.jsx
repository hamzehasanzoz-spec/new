import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, Play, Heart, Sparkles, Flame, Gem } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FACULTIES, getCurriculum, getTrack, flattenTrackLessons, getSystem, facultySlugToKey } from '../../content';
import { getProgress } from './progress';
import { LeagueCard, DailyQuests, HeartsShop } from './Gamification';
import { t } from '../../lib/i18n';
import AnimatedNumber from '../../components/ui/AnimatedNumber';
import { fetchCloudProgress, mergeCloudIntoLocal } from './sync';
import LessonPlayer from './LessonPlayer';

export default function LearnPath({ profile, session }) {
  const initialFaculty = facultySlugToKey(profile?.faculty_slug);
  const [faculty, setFaculty] = useState(initialFaculty);
  const curriculum = useMemo(() => getCurriculum(faculty), [faculty]);
  const [trackId, setTrackId] = useState(curriculum.tracks[0].id);
  const track = useMemo(() => getTrack(curriculum, trackId), [curriculum, trackId]);

  const [progress, setProgress] = useState(getProgress());
  const [activeLesson, setActiveLesson] = useState(null);

  useEffect(() => {
    const h = () => setProgress(getProgress());
    window.addEventListener('meddy-progress-change', h);
    return () => window.removeEventListener('meddy-progress-change', h);
  }, []);

  // جلب التقدّم من السحابة ودمجه مرة واحدة عند الدخول
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;
    fetchCloudProgress(uid).then((rows) => mergeCloudIntoLocal(rows));
  }, [session]);

  useEffect(() => { setTrackId(curriculum.tracks[0].id); }, [faculty]);

  const flat = useMemo(() => flattenTrackLessons(track), [track]);
  const firstIncomplete = flat.findIndex((f) => !progress.completed[f.lesson.id]);
  const currentIndex = firstIncomplete === -1 ? flat.length : firstIncomplete;

  if (activeLesson) {
    return <LessonPlayer lesson={activeLesson} userId={session?.user?.id} onBack={() => setActiveLesson(null)} />;
  }

  // تجميع الدروس حسب الوحدة للعرض
  const units = track.units.map((u) => {
    const items = [];
    u.stages.forEach((s) => s.lessons.forEach((id) => {
      const found = flat.find((f) => f.lesson.id === id);
      if (found) items.push(found);
    }));
    return { unit: u, items };
  });

  let runningIndex = -1;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10 relative" dir="rtl">
      {/* خلفية زخرفية حيوية */}
      <div className="pointer-events-none absolute -top-10 right-0 w-64 h-64 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -left-10 w-56 h-56 rounded-full bg-accent/10 blur-3xl" />
      {/* الرأس: الكلية + المسار + الإحصائيات */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-content">{t('learn.title')}</h1>
            <p className="text-sm text-content-muted">{t('learn.subtitle')}</p>
          </div>
          <div className="flex gap-2">
            <Stat icon={Heart} value={progress.hearts} color="text-danger" />
            <Stat icon={Flame} value={progress.streak.current} color="text-warn" />
            <Stat icon={Gem} value={progress.gems} color="text-accent" />
            <Stat icon={Sparkles} value={progress.xp} color="text-brand" />
          </div>
        </div>

        {/* اختيار الكلية */}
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

        {/* اختيار المسار (Track) */}
        <div className="flex gap-2 flex-wrap">
          {curriculum.tracks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTrackId(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                trackId === t.id ? 'bg-brand/10 text-brand border-brand/30' : 'bg-surface-soft text-content-subtle border-border hover:border-brand/30'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* التحفيز: الدوري + متجر القلوب + المهام اليومية */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LeagueCard />
        <HeartsShop />
      </div>
      <DailyQuests />

      {/* المسار */}
      <div className="space-y-8">
        {units.map(({ unit, items }) => {
          const sys = getSystem(unit.system);
          const Icon = sys.icon;
          return (
            <div key={unit.id} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ background: sys.color }}>
                  <Icon size={22} />
                </div>
                <div>
                  <h2 className="font-bold text-content">{unit.title}</h2>
                  <p className="text-xs text-content-subtle">{sys.en}</p>
                </div>
              </div>

              <div className="relative flex flex-col items-center gap-5 py-2">
                {items.map((it, idx) => {
                  runningIndex += 1;
                  const myIndex = runningIndex;
                  const completed = !!progress.completed[it.lesson.id];
                  const isCurrent = myIndex === currentIndex && !completed;
                  const locked = myIndex > currentIndex;
                  const offset = idx % 2 === 0 ? '-translate-x-6' : 'translate-x-6';
                  return (
                    <div key={it.lesson.id} className={`relative ${offset}`}>
                      {isCurrent && (
                        <>
                          <motion.span
                            className="absolute inset-0 rounded-full"
                            style={{ border: '3px solid var(--brand)' }}
                            animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
                            transition={{ repeat: Infinity, duration: 1.6, ease: 'easeOut' }}
                          />
                          <motion.span
                            className="absolute -top-7 left-1/2 -translate-x-1/2 text-brand"
                            animate={{ y: [0, -5, 0] }}
                            transition={{ repeat: Infinity, duration: 1.2 }}
                          >
                            <Play size={14} className="fill-brand rotate-180" />
                          </motion.span>
                        </>
                      )}
                      <motion.button
                        type="button"
                        disabled={locked}
                        onClick={() => setActiveLesson(it.lesson)}
                        whileHover={locked ? undefined : { scale: 1.08 }}
                        whileTap={locked ? undefined : { scale: 0.92 }}
                        animate={isCurrent ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                        transition={isCurrent ? { repeat: Infinity, duration: 2 } : { type: 'spring', stiffness: 300 }}
                        className={`relative w-16 h-16 rounded-full flex items-center justify-center text-white shadow-elevated ${
                          completed ? 'bg-accent' : isCurrent ? 'bg-brand-gradient' : 'bg-surface-soft text-content-subtle border border-border'
                        }`}
                        aria-label={it.lesson.title}
                      >
                        {completed ? <Check size={28} strokeWidth={3} /> : locked ? <Lock size={24} /> : <Play size={26} className="fill-white" />}
                      </motion.button>
                      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-content-muted whitespace-nowrap">{it.stageTitle}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, value, color }) {
  return (
    <motion.div
      key={value}
      initial={{ scale: 1.25 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
      className="flex items-center gap-1 bg-surface-card border border-border rounded-xl px-2.5 py-1.5"
    >
      <Icon size={16} className={color} />
      <AnimatedNumber value={value} className="text-sm font-bold text-content nums" />
    </motion.div>
  );
}