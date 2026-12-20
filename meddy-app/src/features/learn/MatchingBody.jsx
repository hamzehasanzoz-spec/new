import React, { useEffect, useMemo, useState } from 'react';

/** خلط ثابت حسب معرّف السؤال — نفس الترتيب لكل الطلاب. */
export function shuffleById(id, arr) {
  let seed = 0;
  for (let i = 0; i < String(id).length; i += 1) seed = (seed * 31 + String(id).charCodeAt(i)) >>> 0;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── مطابقة: اختر مصطلحاً ثم تعريفه ──────────────────────────────────────── */
export default function MatchingBody({ question, disabled, feedback, onCorrect, onWrong }) {
  const pairs = question.pairs || [];
  const rights = useMemo(() => shuffleById(question.id, pairs.map((p) => p.right)), [question.id, pairs]);
  const [left, setLeft] = useState(null);
  const [matched, setMatched] = useState({});

  useEffect(() => {
    if (Object.keys(matched).length === pairs.length && pairs.length > 0 && !feedback) onCorrect();
  }, [matched, pairs.length, feedback, onCorrect]);

  const pickRight = (rightValue) => {
    if (disabled || left === null) return;
    if (pairs[left].right === rightValue) {
      setMatched((m) => ({ ...m, [left]: true }));
      setLeft(null);
    } else {
      onWrong();
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-2">
        <p className="text-[10px] font-bold text-content-subtle">المصطلحات</p>
        {pairs.map((p, i) => (
          <button
            key={p.left}
            type="button"
            disabled={disabled || !!matched[i]}
            onClick={() => setLeft(i)}
            className={`w-full text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${
              matched[i] ? 'bg-accent/10 border-accent text-accent'
                : left === i ? 'bg-brand/10 border-brand text-brand font-bold'
                  : 'border-border hover:bg-surface-soft'
            }`}
          >
            {p.left}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-[10px] font-bold text-content-subtle">التعريفات</p>
        {rights.map((r) => {
          const used = Object.keys(matched).length > 0 && pairs.some((p, i) => matched[i] && p.right === r);
          return (
            <button
              key={r}
              type="button"
              disabled={disabled || used}
              onClick={() => pickRight(r)}
              className={`w-full text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${
                used ? 'bg-accent/10 border-accent text-accent' : 'border-border hover:bg-surface-soft'
              }`}
            >
              {r}
            </button>
          );
        })}
      </div>
    </div>
  );
}
