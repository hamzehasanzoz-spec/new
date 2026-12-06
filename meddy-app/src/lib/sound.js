// sound.js — أصوات WebAudio مولّدة برمجياً (بلا أي ملفات صوتية خارجية).
// كل صوت يُبنى من الموجات — لا تحميل، لا قيود، لا اعتماديات.

let ctx = null;
let master = null;
let muted = false;

export function setSoundMuted(m) {
  muted = !!m;
}

export function isSoundMuted() {
  return muted;
}

/** فتح سياق الصوت — يجب أن يحدث داخل حدث تفاعلي للمستخدم (سياسة المتصفح). */
export function unlockAudio() {
  return getCtx();
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone({ freq, freqEnd, duration = 0.12, type = 'sine', volume = 0.25, delay = 0 }) {
  const c = getCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, freq), t0);
  if (freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
  }
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

const SOUNDS = {
  tap: () => tone({ freq: 540, freqEnd: 320, duration: 0.07, type: 'triangle', volume: 0.2 }),
  pop: () => tone({ freq: 700, duration: 0.05, type: 'sine', volume: 0.16 }),
  select: () => tone({ freq: 440, duration: 0.05, type: 'sine', volume: 0.15 }),
  success: () => {
    tone({ freq: 523, duration: 0.1, type: 'sine', volume: 0.22 });
    tone({ freq: 659, duration: 0.1, type: 'sine', volume: 0.22, delay: 0.08 });
    tone({ freq: 784, duration: 0.18, type: 'sine', volume: 0.22, delay: 0.16 });
  },
  error: () => tone({ freq: 330, freqEnd: 210, duration: 0.14, type: 'sawtooth', volume: 0.13 }),
  celebrate: () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      tone({ freq: f, duration: 0.18, type: 'triangle', volume: 0.2, delay: i * 0.09 });
    });
  },
};

/** تشغيل صوت: tap | pop | select | success | error | celebrate */
export function play(name = 'tap') {
  const fn = SOUNDS[name];
  if (typeof fn === 'function') fn();
}

export default { play, setSoundMuted, isSoundMuted, unlockAudio };