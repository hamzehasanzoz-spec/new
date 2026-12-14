import React, { useEffect, useState } from 'react';
import { m } from 'framer-motion';
import { Trophy, Gem, Heart, CheckCircle2, Gift, ShoppingCart, Snowflake } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import {
  getProgress, getLeague, QUESTS, claimQuest, buyHearts,
  buyStreakFreeze, getMaxHearts, getLevel, FREEZE_COST, MAX_FREEZES,
} from './progress';
import { toast } from '../../lib/toast';
import { track } from '../../lib/analytics';

function useProgress() {
  const [p, setP] = useState(getProgress());
  useEffect(() => {
    const h = () => setP(getProgress());
    window.addEventListener('meddy-progress-change', h);
    return () => window.removeEventListener('meddy-progress-change', h);
  }, []);
  return p;
}

export function LeagueCard() {
  const p = useProgress();
  const { current, next, weekly, pct } = getLeague();
  const remaining = next ? Math.max(0, next.min - weekly) : 0;
  return (
    <Card variant="elevated" className="p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ background: current.color }}>
          <Trophy size={22} />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-content">الدوري {current.label}</h3>
            <span className="text-xs text-content-subtle nums">{weekly} XP هذا الأسبوع</span>
          </div>
          <p className="text-[11px] text-content-subtle">
            {next ? `متبقٍ ${remaining} XP إلى ${next.label}` : 'وصلت أعلى دوري — حافظ على وتيرتك'}
          </p>
        </div>
      </div>
      <div className="h-2.5 bg-surface-soft rounded-full overflow-hidden">
        <m.div className="h-full rounded-full" style={{ background: current.color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
      </div>
    </Card>
  );
}

export function DailyQuests() {
  const p = useProgress();
  const claim = (id) => {
    const r = claimQuest(id);
    if (r.ok) toast.success(`+${r.reward} جوهرة`);
  };
  return (
    <Card variant="elevated" className="p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Gift size={18} className="text-brand" />
        <h3 className="font-bold text-content">المهام اليومية</h3>
      </div>
      <div className="space-y-2">
        {QUESTS.map((q) => {
          const val = Math.min(q.target, p.daily[q.metric] || 0);
          const done = val >= q.target;
          const claimed = !!p.daily.claimed[q.id];
          return (
            <div key={q.id} className="flex items-center gap-3 bg-surface-soft rounded-xl px-3 py-2.5 border border-border">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-content">{q.label}</span>
                  <span className="text-[10px] text-content-subtle nums">{val}/{q.target}</span>
                </div>
                <div className="h-1.5 bg-surface-card rounded-full overflow-hidden">
                  <m.div className="h-full bg-brand-gradient" initial={{ width: 0 }} animate={{ width: `${(val / q.target) * 100}%` }} />
                </div>
              </div>
              {claimed ? (
                <CheckCircle2 size={20} className="text-accent shrink-0" />
              ) : done ? (
                <Button size="sm" variant="primary" onClick={() => claim(q.id)}><Gem size={14} /> {q.reward}</Button>
              ) : (
                <span className="text-[10px] text-content-subtle inline-flex items-center gap-0.5 shrink-0"><Gem size={12} /> {q.reward}</span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function HeartsShop() {
  const p = useProgress();
  const maxHearts = getMaxHearts(getLevel(p.xp));
  const full = p.hearts >= maxHearts;
  const buy = () => {
    const r = buyHearts(50);
    track('hearts_purchase', { ok: r.ok, cost: 50, reason: r.reason || '' });
    if (r.ok) toast.success('تم تعبئة القلوب');
    else if (r.reason === 'gems') toast.error('تحتاج 50 جوهرة');
    else toast.info('قلوبك ممتلئة بالفعل');
  };
  return (
    <Card variant="elevated" className="p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-danger/10 border border-danger/20 flex items-center justify-center text-danger">
          <Heart size={22} className="fill-danger" />
        </div>
        <div>
          <h3 className="font-bold text-content">تعبئة القلوب</h3>
          <p className="text-[11px] text-content-subtle inline-flex items-center gap-1">
            <Gem size={12} className="text-accent" /> 50 جوهرة · {p.hearts}/{maxHearts}
          </p>
        </div>
      </div>
      <Button size="sm" variant="outline" onClick={buy} disabled={full}>
        <ShoppingCart size={16} /> {full ? 'ممتلئة' : 'شراء'}
      </Button>
    </Card>
  );
}

export function StreakFreezeShop() {
  const p = useProgress();
  const count = p.freezes || 0;
  const full = count >= MAX_FREEZES;
  const buy = () => {
    const r = buyStreakFreeze();
    track('freeze_purchase', { ok: r.ok, reason: r.reason || '' });
    if (r.ok) toast.success(`تجميد جديد — لديك ${r.freezes}`);
    else if (r.reason === 'gems') toast.error(`تحتاج ${FREEZE_COST} جوهرة`);
    else toast.info('وصلت للحد الأقصى (2)');
  };
  return (
    <Card variant="elevated" className="p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-info/10 border border-info/20 flex items-center justify-center text-info">
          <Snowflake size={22} />
        </div>
        <div>
          <h3 className="font-bold text-content">تجميد السلسلة</h3>
          <p className="text-[11px] text-content-subtle inline-flex items-center gap-1">
            <Gem size={12} className="text-accent" /> {FREEZE_COST} جوهرة · {count}/{MAX_FREEZES} — يحمي سلسلتك عند تفويت يوم
          </p>
        </div>
      </div>
      <Button size="sm" variant="outline" onClick={buy} disabled={full}>
        <ShoppingCart size={16} /> {full ? 'مكتمل' : 'شراء'}
      </Button>
    </Card>
  );
}