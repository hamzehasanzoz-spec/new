import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Zap, Stethoscope, Puzzle, Siren, Trophy, Flame, Sparkles } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import DailyChallenge from './modes/DailyChallenge';
import QuizGame from './modes/QuizGame';
import MedWordle from './modes/MedWordle';
import TriageGame from './modes/TriageGame';
import { getGameProfile, hasPlayedToday } from './lib/store';
import { getStreak } from '../lib/streak';

const GAMES = [
  { id: 'daily', name: 'التحدي اليومي', desc: 'حالة سريرية كاملة كل يوم.', icon: Sparkles, featured: true },
  { id: 'rapid', name: 'إطلاق سريع', desc: 'سؤال كل 15 ثانية.', icon: Zap },
  { id: 'cases', name: 'حالات سريرية', desc: 'سيناريو وتشخيص.', icon: Stethoscope },
  { id: 'wordle', name: 'ميد وردل', desc: 'تشخيص يومي، 6 محاولات.', icon: Puzzle },
  { id: 'triage', name: 'الفرز (الوردية الليلية)', desc: 'فرز المرضى بسرعة.', icon: Siren },
];

export default function GamesHub({ session, profile }) {
  const userId = session?.user?.id;
  const [selected, setSelected] = useState(null);
  const [gp, setGp] = useState(null);
  const [streak, setStreak] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dailyDone, setDailyDone] = useState(false);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    Promise.all([getGameProfile(userId), hasPlayedToday(userId, 'daily'), getStreak(userId)])
      .then(([p, d, s]) => { setGp(p); setDailyDone(d); setStreak(s); })
      .finally(() => setLoading(false));
  }, [userId]);

  const Mode = {
    daily: <DailyChallenge session={session} profile={profile} onBack={() => setSelected(null)} />,
    rapid: <QuizGame modeId="rapid" session={session} profile={profile} onBack={() => setSelected(null)} />,
    cases: <QuizGame modeId="cases" session={session} profile={profile} onBack={() => setSelected(null)} />,
    wordle: <MedWordle session={session} profile={profile} onBack={() => setSelected(null)} />,
    triage: <TriageGame session={session} profile={profile} onBack={() => setSelected(null)} />,
  }[selected];

  if (selected && Mode) return Mode;

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4" dir="rtl">
        <Skeleton variant="text" count={2} className="w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="card" height="140px" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-content mb-1">مركز التحديات</h1>
          <p className="text-sm text-content-muted">تدرّب، العب، وتحدَّ نفسك يومياً.</p>
        </div>
        <div className="flex gap-3">
          <div className="flex items-center gap-2 bg-surface-card border border-border rounded-xl px-3 py-2">
            <Flame size={16} className="text-warn" />
            <span className="text-sm font-bold text-content">{gp?.gamesPlayed || 0}</span>
            <span className="text-[10px] text-content-subtle">جولات</span>
          </div>
          <div className="flex items-center gap-2 bg-surface-card border border-border rounded-xl px-3 py-2">
            <Sparkles size={16} className="text-brand" />
            <span className="text-sm font-bold text-content">{gp?.totalXp || 0}</span>
            <span className="text-[10px] text-content-subtle">XP</span>
          </div>
          <div className="flex items-center gap-2 bg-surface-card border border-border rounded-xl px-3 py-2">
            <Flame size={16} className="text-warn" />
            <span className="text-sm font-bold text-content">{streak?.current || 0}</span>
            <span className="text-[10px] text-content-subtle">المتتالية</span>
          </div>
        </div>
      </div>

      <Card
        variant="elevated"
        className="p-5 relative overflow-hidden cursor-pointer group hover:border-brand/40 transition-all"
        onClick={() => setSelected('daily')}
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand shrink-0 group-hover:scale-105 transition-transform">
            <Sparkles size={26} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-content">التحدي اليومي</h2>
              {dailyDone && <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-bold">مكتمل ✓</span>}
            </div>
            <p className="text-sm text-content-muted mt-0.5">حالة سريرية كاملة كل يوم.</p>
          </div>
          <Button variant="primary" size="sm" onClick={(e) => { e.stopPropagation(); setSelected('daily'); }}>
            {dailyDone ? 'إعادة' : 'ابدأ'}
          </Button>
        </div>
      </Card>

      <div>
        <h2 className="text-lg font-bold text-content mb-3">التحديات</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.filter((g) => !g.featured).map((g) => {
            const Icon = g.icon;
            const best = gp?.bestByMode?.[g.id];
            return (
              <motion.div key={g.id} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }}>
                <Card variant="elevated" className="p-5 cursor-pointer group hover:border-brand/40 transition-all" onClick={() => setSelected(g.id)}>
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-surface-soft border border-border flex items-center justify-center text-brand shrink-0 group-hover:scale-105 transition-transform">
                      <Icon size={20} />
                    </div>
                    {best !== undefined && (
                      <span className="text-[10px] text-content-subtle inline-flex items-center gap-1"><Trophy size={12} /> {best}%</span>
                    )}
                </div>
                <div>
                  <h3 className="font-bold text-content">{g.name}</h3>
                  <p className="text-xs text-content-muted mt-1 leading-relaxed">{g.desc}</p>
                </div>
              </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}