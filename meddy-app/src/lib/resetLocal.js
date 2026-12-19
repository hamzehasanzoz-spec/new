// resetLocal.js — «ابدأ من جديد» على هذا الجهاز فقط.
//
// يمسح التقدّم والمراجعة والاستئناف والصادر، ويُبقي الحساب والملف الشخصي.
// لا يلمس السحابة: مزامنة الدروس في السحابة تبقى كما هي.
import { resetProgress } from '../features/learn/progress.js';
import { clearSrs } from '../features/learn/srs.js';
import { clearResume } from '../features/learn/sessionResume.js';
import { clearExamHistory } from '../features/learn/examHistory.js';
import { clearOutbox } from './outbox.js';
import { LAST_REMINDER_KEY } from './push.js';
import { DAILY_MINUTES_KEY } from './setupPrefs.js';

const SESSION_KEYS = ['meddy_review_intent', 'meddy_resume_intent'];

/**
 * @returns {{ok:boolean}}
 */
export function resetLocalProgress(scope = globalThis) {
  let ok = true;
  try {
    resetProgress();
  } catch {
    ok = false;
  }
  try { clearSrs(); } catch { ok = false; }
  try { clearResume(); } catch { ok = false; }
  try { clearExamHistory(); } catch { ok = false; }
  try { clearOutbox(scope); } catch { ok = false; }

  try {
    SESSION_KEYS.forEach((key) => scope.sessionStorage?.removeItem(key));
  } catch {}
  try {
    scope.localStorage?.removeItem(LAST_REMINDER_KEY);
    // دقائق المذاكرة مرتبطة بهدف XP الذي يعيده resetProgress إلى الافتراضي،
    // فلا نُبقي اختياراً قديماً يناقضه. موعد الامتحان وساعة التذكير تفضيلات
    // شخصية تبقى كما هي، وكذلك «سُئل عن الإشعار» كي لا نكرر الطلب.
    scope.localStorage?.removeItem(DAILY_MINUTES_KEY);
  } catch {}

  try {
    scope.window?.dispatchEvent(new CustomEvent('meddy-progress-change'));
    scope.window?.dispatchEvent(new CustomEvent('meddy-srs-change'));
    scope.window?.dispatchEvent(new CustomEvent('meddy-exam-change'));
  } catch {}

  return { ok };
}
