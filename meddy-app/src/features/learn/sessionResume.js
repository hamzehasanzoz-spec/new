// sessionResume.js — استئناف جلسة قُطعت (إغلاق التطبيق/تبويب آخر).
// نحفظ لقطة صغيرة بعد كل سؤال، ونبني الجلسة نفسها مجدداً من معرّف المادة/الجلسة
// حتى لا نخزّن الأسئلة كاملة في localStorage.

const KEY = 'meddy_resume_v1';
const INTENT_KEY = 'meddy_resume_intent';
const TTL = 48 * 3600 * 1000; // لقطة أقدم من يومين تُهمَل

export function saveResume({
  subjectId, subjectName, sessionId, sessionTitle, answers, nextIndex, total,
}) {
  if (!subjectId || !sessionId || !Array.isArray(answers) || !answers.length) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({
      subjectId,
      subjectName: subjectName || '',
      sessionId,
      sessionTitle: sessionTitle || '',
      answers,
      nextIndex,
      total,
      at: Date.now(),
    }));
  } catch {}
}

export function getResume(now = Date.now()) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const r = JSON.parse(raw);
    if (!r?.subjectId || !r?.sessionId) return null;
    if (!Number.isFinite(r.at) || now - r.at > TTL) {
      localStorage.removeItem(KEY);
      return null;
    }
    if (!Array.isArray(r.answers) || r.answers.length === 0) return null;
    return r;
  } catch {
    return null;
  }
}

export function clearResume() {
  try { localStorage.removeItem(KEY); } catch {}
}

/* ── نيّة الاستئناف بين الرئيسية والمسار ─────────────────────────────────── */
export function requestResumeIntent(resume) {
  if (!resume?.subjectId || !resume?.sessionId) return false;
  try {
    sessionStorage.setItem(INTENT_KEY, JSON.stringify(resume));
    return true;
  } catch {
    return false;
  }
}

export function consumeResumeIntent() {
  try {
    const raw = sessionStorage.getItem(INTENT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(INTENT_KEY);
    const parsed = JSON.parse(raw);
    return parsed?.subjectId ? parsed : null;
  } catch {
    return null;
  }
}
