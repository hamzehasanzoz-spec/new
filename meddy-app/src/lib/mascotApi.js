// mascotApi.js — ناقل أحداث الماسكوت (coachMascotAPI) المعزول عن React.
//
// تستدعيه الشاشات (الدردشة، الجلسات، الامتحان) من أي مكان، ويستمع إليه
// FloatingCoachPro. فصله في وحدة صغيرة يمنع سحب مكوّن الماسكوت إلى حزم الشاشات.
import {
  MASCOT_STATES,
  getMeddyScenario,
  getMeddySymptom,
} from './rive/meddyContract.js';

export const MASCOT_EVENTS = {
  STATE: 'coach-mascot-state',
  SCENARIO: 'coach-mascot-scenario',
  HIDE: 'coach-mascot-hide',
  SHOW: 'coach-mascot-show',
};

function dispatch(name, detail) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return false;
  try {
    const event = detail === undefined
      ? new CustomEvent(name)
      : new CustomEvent(name, { detail });
    window.dispatchEvent(event);
    return true;
  } catch {
    return false;
  }
}

function dispatchState(state) {
  return dispatch(MASCOT_EVENTS.STATE, { state });
}

export const coachMascotAPI = {
  setState: (state) => dispatchState(state),
  happy: () => dispatchState(MASCOT_STATES.HAPPY),
  sad: () => dispatchState(MASCOT_STATES.SAD),
  thinking: () => dispatchState(MASCOT_STATES.THINKING),
  talking: () => dispatchState(MASCOT_STATES.TALKING),
  success: () => dispatchState(MASCOT_STATES.SUCCESS),
  error: () => dispatchState(MASCOT_STATES.ERROR),
  welcome: () => dispatchState(MASCOT_STATES.WELCOME),
  idle: () => dispatchState(MASCOT_STATES.IDLE),
  celebrate: () => dispatchState(MASCOT_STATES.CELEBRATE),

  /** يشغّل سيناريو طبيًا ثم يعيد الماسكوت لحالته السابقة بعد مدته. */
  play: (id) => {
    const def = getMeddyScenario(id);
    if (!def) return null;
    dispatch(MASCOT_EVENTS.SCENARIO, def);
    return def;
  },

  /** يشغّل تفاعل عرض صحي (صداع، حرارة...) بنفس عقد السيناريوهات. */
  symptom: (id) => {
    const def = getMeddySymptom(id);
    if (!def) return null;
    dispatch(MASCOT_EVENTS.SCENARIO, def);
    return def;
  },

  hide: () => dispatch(MASCOT_EVENTS.HIDE),
  show: () => dispatch(MASCOT_EVENTS.SHOW),
};

export { MASCOT_STATES };
