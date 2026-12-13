// exportData.js — نسخة محمولة من تقدّم الطالب على هذا الجهاز.
//
// الملف يخصّ صاحبه ويُحمَّل محلياً؛ لا يُرسل إلى أي خادم. لا نُصدّر معرّف
// المستخدم ولا بريده، بل التقدّم والمراجعة فقط.
import { getProgress } from '../features/learn/progress.js';
import { getReviewCards } from '../features/learn/srs.js';
import { readOutbox } from './outbox.js';

export const EXPORT_VERSION = 1;

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

/**
 * يبني كائن التصدير من الحالة المعطاة. دالة نقية كي تُختبر بلا متصفح.
 */
export function buildExport({
  progress, cards, outbox, now = Date.now(),
} = {}) {
  const p = plainObject(progress);
  return {
    app: 'MEDDY BUDDY',
    kind: 'local-progress',
    version: EXPORT_VERSION,
    exportedAt: new Date(now).toISOString(),
    progress: {
      xp: Number(p.xp) || 0,
      gems: Number(p.gems) || 0,
      hearts: Number.isFinite(p.hearts) ? p.hearts : 5,
      freezes: Number(p.freezes) || 0,
      dailyGoal: Number(p.dailyGoal) || 30,
      streak: p.streak && typeof p.streak === 'object' ? {
        current: Number(p.streak.current) || 0,
        longest: Number(p.streak.longest) || 0,
        lastActive: p.streak.lastActive || null,
      } : null,
      completed: plainObject(p.completed),
      mistakes: plainObject(p.mistakes),
      challenges: plainObject(p.challenges),
      attempts: Array.isArray(p.attempts) ? p.attempts : [],
    },
    review: {
      cards: Array.isArray(cards) ? cards : [],
    },
    pendingSync: (Array.isArray(outbox) ? outbox : []).map((e) => ({
      lessonId: e.lessonId,
      score: Number(e.score) || 0,
      xp: Number(e.xp) || 0,
      at: e.at || null,
    })),
  };
}

/** يحزم الحالة المحلية الحالية للتصدير. */
export function exportLocalData(now = Date.now()) {
  return buildExport({
    progress: getProgress(),
    cards: getReviewCards(),
    outbox: readOutbox(),
    now,
  });
}

/** ينزّل الكائن كملف JSON. يعيد false إن تعذّر (بيئة بلا DOM). */
export function downloadJson(payload, filename = 'meddy-buddy-data.json') {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
