import React from 'react';
import { Heart, Bookmark, RotateCcw } from 'lucide-react';
import StreakCard from '../../components/StreakCard';

/** شريط حالة التعلّم: السلسلة + القلوب + زر المراجعة المستحقة + بنك الأخطاء. */
export default function LearnPathStatusActions({
  userId, hearts, maxHearts, reviewDue, mistakesCount, onReview, onMistakes,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StreakCard userId={userId} />
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs">
        <Heart size={13} className="text-danger" />
        <span className="nums font-semibold text-content">{hearts}/{maxHearts}</span>
      </span>
      {reviewDue > 0 && (
        <button
          type="button"
          onClick={onReview}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand/15"
        >
          <RotateCcw size={13} /> مراجعة
          <span className="nums rounded bg-brand/15 px-1.5 text-[10px]">{reviewDue}</span>
        </button>
      )}
      <button
        type="button"
        onClick={onMistakes}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
      >
        <Bookmark size={13} /> الأخطاء
        {mistakesCount > 0 && (
          <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">{mistakesCount}</span>
        )}
      </button>
    </div>
  );
}
