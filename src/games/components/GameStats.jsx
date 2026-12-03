import React, { useState, useEffect } from 'react';
import { Flame, Trophy, Zap, Stethoscope, Puzzle, Siren, Sparkles, CheckCircle2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import { getGameProfile } from '../lib/store';
import { getStreak } from '../../lib/streak';

const MODE_LABELS = {
  daily: 'التحدي اليومي',
  rapid: 'إطلاق سريع',
  cases: 'حالات سريرية',
  wordle: 'ميد وردل',
  triage: 'الفرز',
};
const MODE_ICONS = {
  daily: Sparkles,
  rapid: Zap,
  cases: Stethoscope,
  wordle: Puzzle,
  triage: Siren,
};

export default function GameStats({ userId, profile }) {
  const [gp, setGp] = useState(null);
  const [streak, setStreak] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    Promise.all([getGameProfile(userId), getStreak(userId)])
      .then(([p, s]) => { setGp(p); setStreak(s); })
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <Card variant="outlined" className="p-6 h-64 flex items-center justify-center">
        <div className="flex items-center gap-2 text-content-muted">
          <span className="animate-pulse rounded-full h-8 w-8 bg-surface-soft" />
          <span className="animate-pulse h-4 w-24 bg-surface-soft rounded-full" />
        </div>
      </Card>
    );
  }

  const totalXp = gp?.totalXp || 0;
  const gamesPlayed = gp?.gamesPlayed || 0;
  const bestByMode = gp?.bestByMode || {};
  const streakDays = streak?.current || 0;

  return (
    <Card variant="elevated" className="p-5 space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-bold text-content">ألعابي</h2>
        <span className="text-xs font-bold text-brand bg-brand/10 border border-brand/20 px-2 py-0.5 rounded-full">
          streak: {streakDays} أيام
        </span>
      </div>

      {/* أرقام رئيسية */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-surface-soft rounded-xl p-3 border border-border">
          <div className="text-[10px] text-content-subtle uppercase font-bold">إجمالي XP</div>
          <div className="text-2xl font-bold text-brand">{totalXp.toLocaleString()}</div>
        </div>
        <div className="bg-surface-soft rounded-xl p-3 border border-border">
          <div className="text-[10px] text-content-subtle uppercase font-bold">جولات لعبت</div>
          <div className="text-2xl font-bold text-content">{gamesPlayed}</div>
        </div>
        <div className="bg-surface-soft rounded-xl p-3 border border-border">
          <div className="text-[10px] text-content-subtle uppercase font-bold">أفضل نتيجة</div>
          <div className="text-2xl font-bold text-content">
            {bestByMode ? Math.max(0, ...Object.values(bestByMode)) : 0}%
          </div>
        </div>
        <div className="bg-surface-soft rounded-xl p-3 border border-border">
          <div className="text-[10px] text-content-subtle uppercase font-bold"> streak مستمرة</div>
          <div className="text-2xl font-bold text-warn">{streakDays}</div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-bold text-content-muted uppercase">أفضل نتيجة حسب النمط</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {(['daily', 'rapid', 'cases', 'wordle', 'triage']).map((mode) => {
            const Icon = MODE_ICONS[mode];
            const best = bestByMode[mode];
            return (
              <Card key={mode} variant="outlined" className="p-2.5 text-center hover:border-brand/40 transition-all" size="sm">
                <Icon size={14} className={`mb-1 ${best ? 'text-brand' : 'text-content-muted'}`} />
                <div className="text-[10px] text-content-subtle truncate">{MODE_LABELS[mode]}</div>
                <div className={`text-xs font-bold ${best ? 'text-content' : 'text-content-muted'}`}>
                  {best !== undefined ? `${best}%` : '—'}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {gamesPlayed === 0 && (
        <div className="text-center py-6 text-content-muted text-sm">
          <span className="inline-flex items-center gap-1"><CheckCircle2 size={16} /></span>
          <p>ابدأ لعب أي لعبة لتظهر إحصائياتك هنا.</p>
        </div>
      )}
    </Card>
  );
}