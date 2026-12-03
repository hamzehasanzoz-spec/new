import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock, RotateCcw, Trophy } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { getGameResults } from '../lib/store';

const MODE_LABELS = {
  daily: 'التحدي اليومي',
  rapid: 'إطلاق سريع',
  cases: 'حالات سريرية',
  wordle: 'ميد وردل',
  triage: 'الفرز',
};

export default function GameHistory({ userId, onBack }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    getGameResults(userId)
      .then(setResults)
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-10" dir="rtl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft size={16} /> رجوع
        </Button>
        <h1 className="text-xl font-bold text-content">سجل النتائج</h1>
      </div>

      {loading && (
        <div className="flex items-center justify-center h-64">
          <span className="text-content-muted">جارٍ تحميل السجل…</span>
        </div>
      )}

      {!loading && results.length === 0 && (
        <Card variant="outlined" className="p-8 text-center text-content-muted">
          <RotateCcw size={24} className="mb-3 opacity-50" />
          <p>لا توجد نتائج بعد. ابدأ بلعب أي لعبة!</p>
        </Card>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-2">
          {results.map((r) => {
            const pct = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
            const date = (r.created_at || '').split('T')[0];
            const time = (r.created_at || '').split('T')[1]?.slice(0, 5) || '';
            return (
              <Card key={r.id} variant="outlined" className="p-3 hover:border-brand/40 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Trophy size={16} className={`text-${pct >= 80 ? 'accent' : pct >= 60 ? 'brand' : 'content-muted'}`} />
                    <span className="font-semibold text-content">{MODE_LABELS[r.mode] || r.mode}</span>
                  </div>
                  <span className="text-[11px] font-bold text-content-muted">
                    {date} {time}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex-1">
                    <div className="text-xs text-content-subtle">النتيجة</div>
                    <div className="font-bold text-content">{r.score} / {r.max_score}</div>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs text-content-subtle">النسبة</div>
                    <div className={`font-bold ${pct >= 80 ? 'text-accent' : pct >= 60 ? 'text-brand' : 'text-red-600'}`}>
                      {pct}%
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs text-content-subtle">XP</div>
                    <div className="font-bold text-brand">{r.xp || 0}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}