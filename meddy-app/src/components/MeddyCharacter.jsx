import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { MASCOT_STATES } from '../lib/rive/meddyContract';

// Rive runtime (~100KB gzip + WASM 2.3MB) لا يُحمَّل إلا بعد قرار FloatingCoachPro.
const RiveStage = lazyWithRetry(() => import('./RiveStage'));

// ألوان الهالة الخفيفة حول الشخصية المعتمدة (Rive) لكل حالة.
const STATE_AURA_COLORS = {
  [MASCOT_STATES.IDLE]: '#7C3AED',
  [MASCOT_STATES.LISTENING]: '#2563EB',
  [MASCOT_STATES.THINKING]: '#B45309',
  [MASCOT_STATES.TALKING]: '#0F766E',
  [MASCOT_STATES.HAPPY]: '#15803D',
  [MASCOT_STATES.SAD]: '#4B5563',
  [MASCOT_STATES.LOADING]: '#7C3AED',
  [MASCOT_STATES.SUCCESS]: '#0F766E',
  [MASCOT_STATES.ERROR]: '#DC2626',
  [MASCOT_STATES.WELCOME]: '#2563EB',
  [MASCOT_STATES.CELEBRATE]: '#B45309',
};

class RiveErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * MeddyCharacter — العرض المرئي لميدي المعتمد (Rive) داخل زر وصولي واحد.
 *
 * لا توجد صور احتياطية قديمة: عندما يسمح الجهاز تُركَّب RiveStage وتُعرض
 * الشخصية المعتمدة فقط. وعند أي فشل (تحميل الحزمة أو ملف .riv أو WASM)
 * يُبلَّغ FloatingCoachPro ليخفي الماسكوت كلياً بلا كسر الصفحة.
 *
 * تفاعل المستخدم (نظرة، hover، drag، لمزة) يُرسل كقيم View Model إلى RiveStage.
 */
export default function MeddyCharacter({
  state = MASCOT_STATES.IDLE,
  pose = null,
  talk = 0,
  size = 90,
  riveActive = false,
  hidden = false,
  floating = true,
  aura = true,
  interactive = true,
  src,
  label = 'ميدي، المساعد الطبي',
  onPoke,
  onRiveError,
}) {
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [pokeSignal, setPokeSignal] = useState(0);

  const rafRef = useRef(0);
  const pendingLookRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!riveActive) {
      setHovered(false);
      setDragging(false);
      setLook({ x: 0, y: 0 });
      pendingLookRef.current = { x: 0, y: 0 };
    }
  }, [riveActive]);

  useEffect(() => () => {
    if (rafRef.current && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
    }
  }, []);

  const resetInteraction = useCallback(() => {
    setHovered(false);
    setDragging(false);
    setLook({ x: 0, y: 0 });
    pendingLookRef.current = { x: 0, y: 0 };
  }, []);

  const handlePointerEnter = useCallback(() => {
    if (!interactive || !riveActive) return;
    setHovered(true);
  }, [interactive, riveActive]);

  const handlePointerMove = useCallback((event) => {
    if (!interactive || !riveActive) return;
    const el = event.currentTarget;
    if (!el || typeof el.getBoundingClientRect !== 'function') return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    pendingLookRef.current = { x, y };
    if (typeof requestAnimationFrame !== 'function' || rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      setLook(pendingLookRef.current);
    });
  }, [interactive, riveActive]);

  const handlePointerDown = useCallback((event) => {
    if (!interactive || !riveActive) return;
    setDragging(true);
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // المتصفح لا يدعم التقاط المؤشر: نكتفي بـ drag=true حتى الإفلات.
    }
  }, [interactive, riveActive]);

  const handlePointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  const handlePointerLeave = useCallback(() => {
    resetInteraction();
  }, [resetInteraction]);

  const handleClick = useCallback(() => {
    if (!interactive) return;
    setPokeSignal((n) => n + 1);
    onPoke?.();
  }, [interactive, onPoke]);

  const handleKeyDown = useCallback((event) => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    event.preventDefault();
    handleClick();
  }, [handleClick]);

  if (!riveActive || !src) return null;

  const auraColor = STATE_AURA_COLORS[state] || STATE_AURA_COLORS[MASCOT_STATES.IDLE];

  return (
    <div
      role="button"
      tabIndex={hidden ? -1 : 0}
      aria-label={label}
      title={label}
      aria-hidden={hidden || undefined}
      className={`relative block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
        floating ? 'meddy-mascot-float' : ''
      }`}
      style={{
        width: size,
        height: size,
        visibility: hidden ? 'hidden' : 'visible',
        pointerEvents: interactive && !hidden ? 'auto' : 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        cursor: interactive && !hidden ? 'pointer' : 'default',
      }}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {aura && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full"
          style={{
            inset: `-${Math.round(size * 0.25)}px`,
            boxShadow: `0 0 20px ${auraColor}40, 0 0 40px ${auraColor}20`,
          }}
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <RiveErrorBoundary onError={onRiveError}>
          <Suspense fallback={null}>
            <RiveStage
              src={src}
              state={state}
              pose={pose}
              talk={talk}
              look={look}
              hover={hovered}
              drag={dragging}
              pokeSignal={pokeSignal}
              active={!hidden}
              onError={onRiveError}
            />
          </Suspense>
        </RiveErrorBoundary>
      </div>
    </div>
  );
}
