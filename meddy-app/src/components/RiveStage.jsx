import React, { useEffect, useRef } from 'react';
import {
  Alignment,
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
} from '@rive-app/react-canvas';
import {
  MEDDY_ARTBOARD,
  MEDDY_STATE_MACHINE,
  resolveMeddyPose,
} from '../lib/rive/meddyContract';
import {
  applyMeddyPose,
  resetMeddyInteraction,
  resolveMeddyViewModel,
  setMeddyDrag,
  setMeddyHover,
  setMeddyLook,
  triggerMeddyPoke,
} from '../lib/rive/meddyVm';
import { configureRiveRuntime } from '../lib/rive/riveRuntime';
import {
  isDocumentHidden,
  shouldUseIntersectionObserver,
} from '../lib/rive/riveVisibility';

// نضبط محمّل WASM مرة واحدة عند تحميل هذه الحزمة الكسولة، قبل أول Rive instance.
configureRiveRuntime(RuntimeLoader);

// إن لم يكتمل تحميل Rive خلال هذه المدة (فشل صامت في WASM مثلاً) نخفي الماسكوت.
const LOAD_TIMEOUT_MS = 15000;

const MEDDY_LAYOUT = new Layout({
  fit: Fit.Contain,
  alignment: Alignment.Center,
});

/**
 * RiveStage — غلاف Rive runtime لشخصية ميدي المعتمدة.
 *
 * يُحمَّل كسولاً من MeddyCharacter فقط. مسؤول عن:
 *  - تشغيل Artboard «Meddy» وState Machine «Meddy Machine» مع autoBind.
 *  - ربط View Model «Meddy» (مع ربط يدوي احتياطي).
 *  - تطبيق الوضعية (hand ثم mood ثم mouth) والكلام والنظرة والتفاعل واللمزة.
 *  - إيقاف الرسم عند إخفاء التبويب أو إخفاء الماسكوت أو خروجه من الشاشة.
 *
 * لا يعرض أي واجهة تفاعلية بنفسه: زر الماسكوت والوصولية في MeddyCharacter.
 */
export default function RiveStage({
  src,
  state = 'idle',
  pose = null,
  talk = 0,
  look = { x: 0, y: 0 },
  hover = false,
  drag = false,
  pokeSignal = 0,
  active = true,
  onError,
}) {
  const callbacksRef = useRef({ onError });
  callbacksRef.current.onError = onError;

  const vmRef = useRef(null);
  const pokeRef = useRef(pokeSignal);
  const resolvedPose = pose || resolveMeddyPose(state);

  const { rive, canvas, RiveComponent } = useRive(
    {
      src,
      artboard: MEDDY_ARTBOARD,
      stateMachine: MEDDY_STATE_MACHINE,
      autoplay: true,
      autoBind: true,
      enableRiveAssetCDN: false,
      layout: MEDDY_LAYOUT,
      onLoadError: () => callbacksRef.current.onError?.(),
    },
    {
      shouldUseIntersectionObserver: shouldUseIntersectionObserver(),
      useDevicePixelRatio: true,
      shouldResizeCanvasToContainer: true,
    },
  );

  // مهلة أمان: لو فشل تحميل WASM/الملف بصمت نخفي الماسكوت بدل إبقاء مساحة فارغة.
  useEffect(() => {
    if (rive) return undefined;
    const timer = setTimeout(() => callbacksRef.current.onError?.(), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [rive]);

  // 1) جهوزية Rive: حلّ View Model «Meddy» وربطه.
  useEffect(() => {
    if (!rive) return undefined;
    const vm = resolveMeddyViewModel(rive);
    vmRef.current = vm;
    return () => {
      resetMeddyInteraction(vm);
      vmRef.current = null;
    };
  }, [rive]);

  // 2) الوضعية: hand ثم mood ثم mouth + قوة الكلام.
  const mood = resolvedPose?.mood;
  const mouth = resolvedPose?.mouth;
  const hand = resolvedPose?.hand;
  useEffect(() => {
    if (!rive) return;
    applyMeddyPose(vmRef.current, { mood, mouth, hand }, { talk });
  }, [rive, mood, mouth, hand, talk]);

  // 3) تتبّع المؤشر والتفاعل (hover/drag/poke).
  useEffect(() => {
    if (!rive) return;
    setMeddyLook(vmRef.current, look.x, look.y);
  }, [rive, look.x, look.y]);

  useEffect(() => {
    if (!rive) return;
    setMeddyHover(vmRef.current, hover);
  }, [rive, hover]);

  useEffect(() => {
    if (!rive) return;
    setMeddyDrag(vmRef.current, drag);
  }, [rive, drag]);

  useEffect(() => {
    if (!rive) return;
    if (pokeSignal === pokeRef.current) return;
    pokeRef.current = pokeSignal;
    triggerMeddyPoke(vmRef.current);
  }, [rive, pokeSignal]);

  // 4) إيقاف الرسم عند إخفاء التبويب أو إخفاء الماسكوت أو خروجه من الشاشة.
  //    useRive يتولّى الخروج من الشاشة عبر IntersectionObserver، وهنا نضيف
  //    visibilitychange وactive (إخفاء المستخدم للماسكوت).
  useEffect(() => {
    if (!rive) return undefined;
    const updateRendering = () => {
      let inView = true;
      if (canvas && typeof canvas.getBoundingClientRect === 'function') {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const viewHeight = window.innerHeight || document.documentElement?.clientHeight || 0;
          const viewWidth = window.innerWidth || document.documentElement?.clientWidth || 0;
          inView = rect.bottom > 0 && rect.right > 0 && rect.top < viewHeight && rect.left < viewWidth;
        }
      }
      if (active && !isDocumentHidden() && inView) rive.startRendering?.();
      else rive.stopRendering?.();
    };
    document.addEventListener('visibilitychange', updateRendering);
    updateRendering();
    return () => document.removeEventListener('visibilitychange', updateRendering);
  }, [rive, canvas, active]);

  return (
    <RiveComponent
      aria-hidden="true"
      tabIndex={-1}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
