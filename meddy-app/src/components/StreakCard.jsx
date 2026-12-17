import React, { useState, useEffect, useRef } from 'react';
import { Flame, Trophy, CheckCircle2, AlertTriangle, Snowflake, Share2 } from 'lucide-react';
import { getStreak } from '../lib/streak';
import { getFreezeCount, getProgress } from '../features/learn/progress';
import { dayKey, shiftDayKey, isDayKeyToday } from '../lib/dateKey';
import { STREAK_MILESTONES, nextStreakMilestone, streakMilestone } from '../lib/achievements';
import ShareCard from './ui/ShareCard';

/** بناء شبكة 30 يوماً من السلسلة المحلية عند غياب بيانات السحابة. */
function buildLocalDays(local) {
  const active = new Set();
  if (local?.lastActive && local.current > 0) {
    for (let i = 0; i < local.current; i += 1) {
      active.add(shiftDayKey(local.lastActive, -i));
    }
  }
  const today = dayKey();
  const days = [];
  for (let i = 29; i >= 0; i -= 1) {
    const key = shiftDayKey(today, -i);
    days.push({ date: key, active: active.has(key), isToday: i === 0 });
  }
  return days;
}

export default function StreakCard({ userId }) {
  const [streak, setStreak] = useState(null);
  const [local, setLocal] = useState(() => getProgress().streak);
  const [open, setOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!userId) return;
    load();
  }, [userId]);

  useEffect(() => {
    const sync = () => setLocal(getProgress().streak);
    window.addEventListener('meddy-progress-change', sync);
    return () => window.removeEventListener('meddy-progress-change', sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const load = async () => {
    try {
      const data = await getStreak(userId);
      setStreak(data);
    } catch (err) {
      console.error(err);
    }
  };

  const cloud = streak;
  const view = {
    current: Math.max(cloud?.current || 0, local.current || 0),
    longest: Math.max(cloud?.longest || 0, local.longest || 0),
    todayDone: !!cloud?.todayDone || isDayKeyToday(local.lastActive),
    days: cloud?.days?.length ? cloud.days : buildLocalDays(local),
  };

  const { current, longest, todayDone, days } = view;
  const freezes = getFreezeCount();

  return (
    <div ref={wrapperRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`سلسلة ${current} يوم`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 12px',
          background: current > 0 ? '#FEF3C7' : 'var(--surface-soft)',
          border: `1px solid ${current > 0 ? '#F59E0B' : 'var(--surface-border)'}`,
          borderRadius: 12,
          cursor: 'pointer',
          fontWeight: 700,
          fontSize: '0.85em',
          color: current > 0 ? '#92400E' : 'var(--content-muted)',
          fontFamily: 'inherit',
        }}
      >
        <span style={{ display: 'inline-flex', filter: current > 0 ? 'none' : 'grayscale(0.5)' }}>
          <Flame size={17} />
        </span>
        <span className="nums">{current}</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '300px',
            maxWidth: '90vw',
            background: 'var(--surface-card)',
            border: '1px solid var(--surface-border)',
            borderRadius: 16,
            padding: 16,
            boxShadow: 'var(--shadow-xl)',
            zIndex: 9999,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ display: 'inline-flex' }}><Flame size={26} /></span>
              <div>
                <div style={{ fontSize: '1.3em', fontWeight: 800, color: 'var(--content-default)', lineHeight: 1 }}>
                  {current}
                </div>
                <div style={{ fontSize: '0.72em', color: 'var(--content-muted)', marginTop: 2 }}>
                  {current === 1 ? 'يوم متتالي' : 'أيام متتالية'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ background: 'var(--surface-soft)', borderRadius: 8, padding: '5px 10px', fontSize: '0.72em', color: 'var(--content-muted)', fontWeight: 600 }}>
                <span className="inline-flex items-center gap-1"><Trophy size={13} /> {longest}</span>
              </div>
              {freezes > 0 && (
                <div
                  title={`لديك ${freezes} تجميد — يحمي سلسلتك عند تفويت يوم`}
                  style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '5px 8px', fontSize: '0.72em', color: '#1D4ED8', fontWeight: 700 }}
                >
                  <span className="inline-flex items-center gap-1"><Snowflake size={13} /> {freezes}</span>
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              background: todayDone ? '#F0FDF4' : '#FEF2F2',
              border: `1px solid ${todayDone ? '#10B981' : '#FCA5A5'}`,
              borderRadius: 8,
              padding: '7px 10px',
              fontSize: '0.78em',
              color: todayDone ? '#065F46' : '#991B1B',
              marginBottom: 12,
              fontWeight: 600,
              textAlign: 'center',
            }}
          >
            {todayDone ? <span className="inline-flex items-center justify-center gap-1"><CheckCircle2 size={14} /> أحسنت! أنجزت نشاطًا اليوم</span> : <span className="inline-flex items-center justify-center gap-1"><AlertTriangle size={14} /> لم تُنجز أي نشاط اليوم</span>}
          </div>

          {(() => {
            const nextMilestone = nextStreakMilestone(current);
            if (!nextMilestone) return null;
            const prev = STREAK_MILESTONES.filter((m) => m < nextMilestone).pop() || 0;
            const pct = Math.min(100, Math.round(((current - prev) / (nextMilestone - prev)) * 100));
            return (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72em', color: 'var(--content-muted)', marginBottom: 4, fontWeight: 600 }}>
                  <span>المعلَم التالي</span>
                  <span className="nums">{current} / {nextMilestone}</span>
                </div>
                <div style={{ height: 6, borderRadius: 999, background: 'var(--surface-soft)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: '#F59E0B', borderRadius: 999 }} />
                </div>
              </div>
            );
          })()}

          {streakMilestone(current) && (
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              style={{
                width: '100%',
                marginBottom: 12,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid #F59E0B',
                background: '#FFFBEB',
                color: '#92400E',
                fontFamily: 'inherit',
                fontWeight: 700,
                fontSize: '0.78em',
                cursor: 'pointer',
              }}
            >
              <span className="inline-flex items-center justify-center gap-1.5">
                <Share2 size={13} /> شارك إنجاز السلسلة ({current} يوماً)
              </span>
            </button>
          )}

          <div style={{ fontSize: '0.7em', color: 'var(--content-muted)', marginBottom: 6, fontWeight: 600 }}>
            آخر 30 يومًا
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 3 }}>
            {days.map((d) => (
              <div
                key={d.date}
                title={d.date}
                style={{
                  aspectRatio: '1',
                  borderRadius: 3,
                  background: d.active ? '#F59E0B' : 'var(--surface-soft)',
                  border: d.isToday ? '2px solid #92400E' : 'none',
                }}
              />
            ))}
          </div>
        </div>
      )}

      <ShareCard
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={`سلسلة ${current} يوماً`}
        subtitle="التزام يومي على MEDDY BUDDY"
        icon={Flame}
        stats={[
          { label: 'الحالية', value: `${current}` },
          { label: 'الأطول', value: `${longest}` },
        ]}
      />
    </div>
  );
}