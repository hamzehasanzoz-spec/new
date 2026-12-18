/** يحوّل الثواني إلى صيغة mm:ss (يتحمّل القيم السالبة أو غير الرقمية). */
export function formatClock(sec) {
  const n = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
