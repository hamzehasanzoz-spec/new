import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { getStreak } from '../lib/streak';

export default function StreakCard({ userId }) {
  const [streak, setStreak] = useState(null);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!userId) return;
    load();
  }, [userId]);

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

  if (!streak) return null;

  const { current, longest, todayDone, days } = streak;

  return (
    <div ref={wrapperRef} style={{ position: 'relative', display: 'inline-block' }}>
      <motion.button
        onClick={() => setOpen(!open)}
        animate={current > 0 ? { scale: [1, 1.07, 1] } : { scale: 1 }}
        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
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
        <span style={{ fontSize: '1.15em', filter: current > 0 ? 'none' : 'grayscale(0.5)' }}>🔥</span>
        <motion.span
          animate={current > 0 ? { scale: [1, 1.25, 1], rotate: [0, -4, 0] } : {}}
          transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
        >
          🔥
        </motion.span>
        <span>{current}</span>
      </motion.button>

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
              <span style={{ fontSize: '1.8em' }}>🔥</span>
              <div>
                <div style={{ fontSize: '1.3em', fontWeight: 800, color: 'var(--content-default)', lineHeight: 1 }}>
                  {current}
                </div>
                <div style={{ fontSize: '0.72em', color: 'var(--content-muted)', marginTop: 2 }}>
                  {current === 1 ? 'يوم متتالي' : 'أيام متتالية'}
                </div>
              </div>
            </div>
            <div style={{ background: 'var(--surface-soft)', borderRadius: 8, padding: '5px 10px', fontSize: '0.72em', color: 'var(--content-muted)', fontWeight: 600 }}>
              🏆 {longest}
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
            {todayDone ? '✅ أحسنت! أنجزت نشاطًا اليوم' : '⚠️ لم تُنجز أي نشاط اليوم'}
          </div>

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
    </div>
  );
}