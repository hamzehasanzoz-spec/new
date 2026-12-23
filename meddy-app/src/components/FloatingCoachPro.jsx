import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import MeddyCharacter from './MeddyCharacter';
import {
  isValidMeddyPose,
  resolveMeddyPose,
} from '../lib/rive/meddyContract';
import { getRiveMascotSrc, isRiveEnabled } from '../lib/riveConfig';
import { MASCOT_EVENTS, MASCOT_STATES, coachMascotAPI } from '../lib/mascotApi';
import { readMascotVisible, writeMascotVisible } from '../lib/rive/mascotPrefs';
import { runWhenIdle } from '../lib/prefetch';
import { useMotionReduced } from '../hooks/useMotionReduced';
import {
  getNavigatorConnection,
  shouldLoadRive,
} from '../lib/rive/riveVisibility';

const VALID_STATES = new Set(Object.values(MASCOT_STATES));
const POKE_HAPPY_MS = 1800;

/**
 * FloatingCoachPro — ماسكوت ميدي الطافي، يُركَّب مرة واحدة في AppLayout.
 *
 * - الشخصية المعتمدة (Rive) فقط: لا صور ثابتة ولا ماسكوت قديم.
 * - يُحمَّل Rive كسولاً بعد أول رسم وفي وقت الخمول.
 * - إن لم يتوفر Rive (تقليل الحركة، شبكة بطيئة/توفير بيانات، أوفلاين،
 *   تعطيل VITE_RIVE_ENABLED، أو أي خطأ تحميل) يُخفى الماسكوت كلياً.
 * - يستمع لأحداث coachMascotAPI (حالة/سيناريو/إخفاء/إظهار) من أي شاشة.
 * - يوقف الرسم عند الإخفاء ويحفظ تفضيل الإظهار/الإخفاء محلياً.
 */
export default function FloatingCoachPro({
  size = 90,
  visible = true,
  floating = true,
  aura = true,
  interactive = true,
  zIndex = 200,
  src,
}) {
  const resolvedSrc = src || getRiveMascotSrc();
  const reducedMotion = useMotionReduced();

  const [isVisible, setIsVisible] = useState(() => visible && readMascotVisible());
  useEffect(() => {
    if (!visible) setIsVisible(false);
  }, [visible]);
  const [currentState, setCurrentState] = useState(MASCOT_STATES.IDLE);
  const [scenarioPose, setScenarioPose] = useState(null);
  const [riveAllowed, setRiveAllowed] = useState(false);
  const [riveFailed, setRiveFailed] = useState(false);

  const previousStateRef = useRef(MASCOT_STATES.IDLE);
  const scenarioTimerRef = useRef(null);
  const pokeTimerRef = useRef(null);
  const pokeRestoreRef = useRef(MASCOT_STATES.IDLE);

  const clearScenarioTimer = useCallback(() => {
    if (scenarioTimerRef.current) {
      clearTimeout(scenarioTimerRef.current);
      scenarioTimerRef.current = null;
    }
  }, []);

  const clearPokeTimer = useCallback(() => {
    if (pokeTimerRef.current) {
      clearTimeout(pokeTimerRef.current);
      pokeTimerRef.current = null;
    }
  }, []);

  // أحداث التطبيق: حالة جديدة، سيناريو/عرض طبي، إخفاء/إظهار.
  useEffect(() => {
    const handleState = (event) => {
      const next = event?.detail?.state;
      if (!VALID_STATES.has(next)) return;
      clearScenarioTimer();
      setScenarioPose(null);
      clearPokeTimer();
      previousStateRef.current = next;
      setCurrentState(next);
    };

    const handleScenario = (event) => {
      const def = event?.detail;
      if (!def || !isValidMeddyPose(def)) return;
      clearScenarioTimer();
      if (pokeTimerRef.current) {
        clearPokeTimer();
        setCurrentState(pokeRestoreRef.current || MASCOT_STATES.IDLE);
      }
      setScenarioPose({ mood: def.mood, mouth: def.mouth, hand: def.hand });
      const raw = Number(def.duration);
      const duration = Number.isFinite(raw) && raw > 0 ? raw : 3000;
      scenarioTimerRef.current = setTimeout(() => {
        scenarioTimerRef.current = null;
        setScenarioPose(null);
      }, duration);
    };

    const handleHide = () => {
      setIsVisible(false);
      writeMascotVisible(false);
    };

    const handleShow = () => {
      setIsVisible(true);
      writeMascotVisible(true);
    };

    window.addEventListener(MASCOT_EVENTS.STATE, handleState);
    window.addEventListener(MASCOT_EVENTS.SCENARIO, handleScenario);
    window.addEventListener(MASCOT_EVENTS.HIDE, handleHide);
    window.addEventListener(MASCOT_EVENTS.SHOW, handleShow);
    return () => {
      window.removeEventListener(MASCOT_EVENTS.STATE, handleState);
      window.removeEventListener(MASCOT_EVENTS.SCENARIO, handleScenario);
      window.removeEventListener(MASCOT_EVENTS.HIDE, handleHide);
      window.removeEventListener(MASCOT_EVENTS.SHOW, handleShow);
    };
  }, [clearPokeTimer, clearScenarioTimer]);

  useEffect(() => () => {
    clearScenarioTimer();
    clearPokeTimer();
  }, [clearPokeTimer, clearScenarioTimer]);

  // قرار تحميل Rive: بعد أول رسم + وقت الخمول، وليس عند تقليل الحركة/شبكة بطيئة/أوفلاين.
  useEffect(() => {
    if (!resolvedSrc || riveFailed || !isRiveEnabled()) {
      setRiveAllowed(false);
      return undefined;
    }
    const allowed = shouldLoadRive({
      enabled: true,
      reducedMotion,
      connection: getNavigatorConnection(),
      online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    });
    if (!allowed) {
      setRiveAllowed(false);
      return undefined;
    }
    let cancelled = false;
    const cancelIdle = runWhenIdle(() => {
      if (!cancelled) setRiveAllowed(true);
    }, { timeout: 2000 });
    return () => {
      cancelled = true;
      cancelIdle?.();
    };
  }, [resolvedSrc, reducedMotion, riveFailed]);

  const riveActive = riveAllowed && !reducedMotion && !riveFailed;

  const handleRiveError = useCallback(() => {
    setRiveAllowed(false);
    setRiveFailed(true);
  }, []);

  const handlePoke = useCallback(() => {
    if (scenarioPose) return;
    clearPokeTimer();
    pokeRestoreRef.current = currentState === MASCOT_STATES.HAPPY
      ? previousStateRef.current
      : currentState;
    setCurrentState(MASCOT_STATES.HAPPY);
    pokeTimerRef.current = setTimeout(() => {
      pokeTimerRef.current = null;
      setCurrentState(pokeRestoreRef.current || MASCOT_STATES.IDLE);
    }, POKE_HAPPY_MS);
  }, [clearPokeTimer, currentState, scenarioPose]);

  const toggleVisibility = useCallback(() => {
    const next = !isVisible;
    setIsVisible(next);
    writeMascotVisible(next);
  }, [isVisible]);

  const activePose = scenarioPose || resolveMeddyPose(currentState);
  const talk = activePose?.mood === 'speaking' ? 1 : 0;

  // لا fallback بصري: إن لم يكن Rive مسموحاً أو فشل تحميله نخفي الماسكوت كلياً.
  if (!riveActive) return null;

  return (
    <div className="meddy-mascot-dock" style={{ zIndex }} data-mascot-state={currentState}>
      <div className="relative" style={{ width: size, height: size }}>
        <MeddyCharacter
          state={currentState}
          pose={activePose}
          talk={talk}
          size={size}
          riveActive={riveActive}
          hidden={!isVisible}
          src={resolvedSrc}
          floating={floating}
          aura={aura}
          interactive={interactive}
          onPoke={handlePoke}
          onRiveError={handleRiveError}
        />
        <button
          type="button"
          onClick={toggleVisibility}
          aria-label={isVisible ? 'إخفاء المساعد' : 'إظهار المساعد'}
          title={isVisible ? 'إخفاء المساعد' : 'إظهار المساعد'}
          className="meddy-mascot-toggle absolute -top-3 -right-3"
        >
          {isVisible
            ? <EyeOff size={16} aria-hidden="true" />
            : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

// إعادة التصدير للتوافق مع أي مستورد قديم؛ المصدر الآن وحدة نقية بلا React.
export { coachMascotAPI, MASCOT_STATES };
