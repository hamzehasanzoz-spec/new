import React, { useState, useEffect } from 'react';
import { ArrowLeft, Zap, Stethoscope, Puzzle, Siren, Trophy, Flame, Sparkles, Lock } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import DailyChallenge from './modes/DailyChallenge';
import { getGameProfile, hasPlayedToday } from './lib/store';

const GAMES = [
  { id: 'daily', name: 'التحدي اليومي', desc: 'حالة سريرية كاملة كل يوم — القرار والنتيجة.', icon: Sparkles, featured: true },
  { id: 'rapid', name: 'إطلاق سريع', desc: 'سؤال كل 15 ثانية. الغريزة فقط.', icon: Zap },
  { id: 'cases', name: 'حالات سريرية', desc: 'اقرأ السيناريو والتزم بتشخيص.', icon: Stethoscope },
  { id: 'wordle', name: 'ميد وردل', desc: 'تشخيص يومي، 6 محاولات.', icon: Puzzle },
  { id: 'triage', name: 'الفرز (الوردية الليلية)', desc: '4 مرضى، 4 فئات، 60 ثانية.', icon: Siren },
];

export default function GamesHub({ session, profile }) {
  const userId = session?.user?.id;
  const [selected, setSelected] = useState(null);
  const [gp, setGp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dailyDone, setDailyDone] = useState(false);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    Promise.all([getGameProfile(userId), hasPlayedToday(userId, 'daily')])
      .then(([p, d]) => { setGp(p); setDailyDone(d); })
      .finally(() => setLoading(false));
  }, [userId]);

  if (selected === 'daily') {
    return <DailyChallenge session={session} profile={profile} onBack={() => setSelected(null)} />;
  }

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
      {/* الرأس + الإحصائيات */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-content mb-1">مركز الألعاب</h1>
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
        </div>
      </div>

      {/* التحدي اليومي — بارز */}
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
            <p className="text-sm text-content-muted mt-0.5">حالة سريرية كاملة كل يوم — اتخذ القرارات وشاهد النتيجة.</p>
          </div>
          <Button variant="primary" size="sm" onClick={(e) => { e.stopPropagation(); setSelected('daily'); }}>
            {dailyDone ? 'إعادة' : 'ابدأ'}
          </Button>
        </div>
      </Card>

      {/* بقية الألعاب */}
      <div>
        <h2 className="text-lg font-bold text-content mb-3">الألعاب</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.filter((g) => !g.featured).map((g) => {
            const Icon = g.icon;
            const best = gp?.bestByMode?.[g.id];
            return (
              <Card key={g.id} variant="elevated" className="p-5 flex flex-col gap-3 opacity-90">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-surface-soft border border-border flex items-center justify-center text-brand">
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
                <Button variant="ghost" size="sm" fullWidth disabled className="mt-auto">
                  <Lock size={14} /> قريباً
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}