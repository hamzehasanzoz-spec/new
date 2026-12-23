// meddyVm.js — كتابة قيم View Model في Rive عبر واجهة runtime.
//
// الدوال تستقبل vm (ViewModelInstance) أو null وتتجاهل غيابه بهدوء، فتعمل
// قبل جهوزية Rive أو عند العودة للصورة الثابتة. قابلة للاختبار بكائن وهمي.
import { MEDDY_VIEW_MODEL } from './meddyContract.js';

const clamp = (value, min, max) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, n));
};

/**
 * تطبيق الوضعية (hand ثم mood ثم mouth حسب ترتيب README) وقوة الكلام.
 * ترتيب hand قبل mood مهم لأن حالة اليد في الـ State Machine تعتمد على mood.
 */
export function applyMeddyPose(vm, pose, { talk = 0 } = {}) {
  if (!vm || !pose) return false;
  const hand = typeof vm.enum === 'function' ? vm.enum('hand') : null;
  const mood = typeof vm.enum === 'function' ? vm.enum('mood') : null;
  const mouth = typeof vm.enum === 'function' ? vm.enum('mouth') : null;
  if (hand) hand.value = pose.hand;
  if (mood) mood.value = pose.mood;
  if (mouth) mouth.value = pose.mouth;
  const talkProp = typeof vm.number === 'function' ? vm.number('talk') : null;
  if (talkProp) talkProp.value = clamp(talk, 0, 1);
  return Boolean(hand || mood || mouth);
}

export function setMeddyLook(vm, x, y) {
  if (!vm) return;
  const lookX = typeof vm.number === 'function' ? vm.number('lookX') : null;
  const lookY = typeof vm.number === 'function' ? vm.number('lookY') : null;
  if (lookX) lookX.value = clamp(x, -1, 1);
  if (lookY) lookY.value = clamp(y, -1, 1);
}

export function setMeddyHover(vm, value) {
  if (!vm) return;
  const hover = typeof vm.boolean === 'function' ? vm.boolean('hover') : null;
  if (hover) hover.value = !!value;
}

export function setMeddyDrag(vm, value) {
  if (!vm) return;
  const drag = typeof vm.boolean === 'function' ? vm.boolean('drag') : null;
  if (drag) drag.value = !!value;
}

export function triggerMeddyPoke(vm) {
  if (!vm) return;
  const poke = typeof vm.trigger === 'function' ? vm.trigger('poke') : null;
  if (poke && typeof poke.trigger === 'function') poke.trigger();
}

export function resetMeddyInteraction(vm) {
  if (!vm) return;
  setMeddyLook(vm, 0, 0);
  setMeddyHover(vm, false);
  setMeddyDrag(vm, false);
}

/**
 * يعيد نسخة View Model المرتبطة بـ Rive. autoBind يملأ viewModelInstance
 * تلقائياً؛ وإن لم يفعل (اختلاف إصدار/ملف) ننشئ نسخة من ViewModel الافتراضي
 * ونربطها مرة واحدة.
 */
export function resolveMeddyViewModel(rive) {
  if (!rive) return null;
  if (rive.viewModelInstance) return rive.viewModelInstance;
  try {
    const definition = (typeof rive.viewModelByName === 'function' && rive.viewModelByName(MEDDY_VIEW_MODEL))
      || (typeof rive.defaultViewModel === 'function' ? rive.defaultViewModel() : null);
    const instance = definition && typeof definition.defaultInstance === 'function'
      ? definition.defaultInstance()
      : null;
    if (!instance) return null;
    if (typeof rive.setViewModelInstance === 'function') rive.setViewModelInstance(instance);
    if (typeof rive.bind === 'function') rive.bind();
    return instance;
  } catch {
    return null;
  }
}
