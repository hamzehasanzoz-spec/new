import React, { useState, useMemo } from 'react';
import { ArrowLeft, RotateCcw, Lightbulb, PartyPopper } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { WORDLE_BANK, MAX_CLUES } from '../data/wordlePuzzles';
import { facultyToTrack } from '../lib/track';
import { saveGameResult } from '../lib/store';
import { toast } from '../../lib/toast';

function dayIndex() {
  return Math.floor(Date.now() / 86400000);
}

function buildClues(label, category) {
  const words = label.split(' ');
  const clues = [`الفئة: ${category}`, `عدد الكلمات: ${words.length}`, `عدد الأحرف: ${label.replace(/\s/g, '').length}`];
  clues.push(`يبدأ بـ: ${words[0][0]}...`);
  clues.push(`آخر كلمة: ${words[words.length - 1]}`);
  const mid = words[Math.floor(words.length / 2)];
  clues.push(`كلمة داخلية: ${mid[0]}... (${mid.length} أحرف)`);
  return clues;
}

export default function MedWordle({ session, profile, onBack }) {
  const userId = session?.user?.id;
  const track = facultyToTrack(profile);
  const bank = WORDLE_BANK[track] || WORDLE_BANK.medicine;
  const puzzle = useMemo(() => bank[dayIndex() % bank.length], [bank]);
  const clues = useMemo(() => buildClues(puzzle.label, puzzle.category), [puzzle]);

  const [guess, setGuess] = useState('');
  const [guesses, setGuesses] = useState([]);
  const [done, setDone] = useState(false);
  const [won, setWon] = useState(false);

  const revealed = Math.min(MAX_CLUES, 1 + guesses.length);

  const submit = async () => {
    if (!guess.trim() || done) return;
    const g = guess.trim();
    const correct = g.toLowerCase() === puzzle.label.toLowerCase();
    const next = [...guesses, g];
    setGuesses(next);
    setGuess('');
    if (correct) {
      setWon(true); setDone(true);
      await saveGameResult(userId, { mode: 'wordle', score: MAX_CLUES - next.length + 1, maxScore: MAX_CLUES, xp: 60 });
      toast.success('أحسنت! تشخيص صحيح');
    } else if (next.length >= MAX_CLUES) {
      setDone(true);
      await saveGameResult(userId, { mode: 'wordle', score: 0, maxScore: MAX_CLUES, xp: 0 });
    }
  };

  const restart = () => { setGuess(''); setGuesses([]); setDone(false); setWon(false); };

  return (
    <div className="max-w-2xl mx-auto space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <span className="text-sm text-content-muted">محاولة {guesses.length} / {MAX_CLUES}</span>
      </div>

      <Card variant="elevated" className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-brand"><Lightbulb size={18} /><h3 className="font-bold">خمّن التشخيص</h3></div>
        <div className="space-y-2">
          {clues.slice(0, revealed).map((c, i) => (
            <p key={i} className="text-sm text-content bg-surface-soft rounded-lg px-3 py-2">{c}</p>
          ))}
        </div>

        {!done ? (
          <div className="flex gap-2">
            <input value={guess} onChange={(e) => setGuess(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
              placeholder="اكتب التشخيص..."
              className="flex-1 bg-surface-soft border border-border rounded-xl px-4 py-3 text-sm text-content focus:outline-none focus:border-brand" />
            <Button variant="primary" onClick={submit}>تخمين</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className={`flex items-center justify-center gap-2 text-center font-bold ${won ? 'text-accent' : 'text-danger'}`}>
              {won ? <><PartyPopper size={18} /> تشخيص صحيح!</> : `الإجابة: ${puzzle.label}`}
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={restart}><RotateCcw size={16} /> إعادة</Button>
              <Button variant="primary" onClick={onBack}>العودة للألعاب</Button>
            </div>
          </div>
        )}

        {guesses.length > 0 && (
          <div className="border-t border-border pt-3">
            <p className="text-xs text-content-subtle mb-1">محاولاتك:</p>
            {guesses.map((g, i) => <p key={i} className="text-xs text-content-muted line-through">{g}</p>)}
          </div>
        )}
      </Card>
    </div>
  );
}