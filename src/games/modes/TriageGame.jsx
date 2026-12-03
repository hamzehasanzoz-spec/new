import React, { useState, useMemo } from 'react';
import { ArrowLeft, Clock, CheckCircle2, RotateCcw } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { TRIAGE_CASES, TRIAGE_TIME_LIMIT } from '../data/triageCases';
import { facultyToTrack } from '../lib/track';
import { saveGameResult } from '../lib/store';
import { toast } from '../../lib/toast';

const COLORS = {
  immediate: { bg: 'bg-danger/20 border border-danger/30 text-danger', ring: 'ring-danger/50' },
  urgent: { bg: 'bg-warn/20 border border-warn/30 text-warn', ring: 'ring-warn/50' },
  'less-urgent': { bg: 'bg-info/20 border border-info/30 text-info', ring: 'ring-info/50' },
  'non-urgent': { bg: 'bg-accent/20 border border-accent/30 text-accent', ring: 'ring-accent/50' },
};

export default function TriageGame({ session, profile, onBack }) {
  const userId = session?.user?.id;
  const track = facultyToTrack(profile);
  const cases = TRIAGE_CASES[track] || TRIAGE_CASES.medicine;
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TRIAGE_TIME_LIMIT);
  const [categorized, setCategorized] = useState({}); // id -> category
  const [finished, setFinished] = useState(false);

  const patients = cases.patients || [];
  const total = patients.length;

  useEffect(() => {
    if (!finished && timeLeft > 0) {
      const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearTimeout(id);
    }
  }, [timeLeft, finished]);

  const totalScore = useMemo(() => {
    let s = 0;
    patients.forEach((p) => {
      const picked = categorized[p.id];
      const correct = picked === p.category;
      if (p.category === 'immediate') s += correct ? 4 : -2;
      else if (p.category === 'urgent') s += correct ? 3 : -1;
      else s += correct ? 2 : -1;
    });
    return Math.max(0, s);
  }, [categorized, patients]);

  const pick = (patientId, category) => {
    setCategorized((prev) => ({ ...prev, [patientId]: category }));
    if (Object.keys(categorized).length + 1 >= patients.length) {
      setFinished(true);
    }
  };

  const finish = async () => {
    await saveGameResult(userId, { mode: 'triage', score: totalScore, maxScore: total * 4, xp: Math.round(totalScore / total) * 30 });
    setFinished(true);
    toast.success('تم حفظ نتيجة الفرز');
  };

  const restart = () => {
    setIndex(0); setCategorized({}); setFinished(false); setTimeLeft(TRIAGE_TIME_LIMIT);
  };

  if (finished) {
    const pct = Math.round((totalScore / (total * 4)) * 100);
    return (
      <div className="max-w-2xl mx-auto space-y-5" dir="rtl">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <Card variant="elevated" className="p-6 text-center">
          <div className="text-5xl font-extrabold text-brand mb-2">{pct}%</div>
          <p className="text-content-muted">{totalScore} من {total * 4} نقطة · المتبقي {timeLeft}ث</p>
        </Card>
        <div className="flex gap-3">
          <Button variant="outline" onClick={restart}><RotateCcw size={16} /> إعادة</Button>
          <Button variant="primary" onClick={onBack}>العودة للألعاب</Button>
        </div>
      </div>
    );
  }

  const patient = patients[index];
  return (
    <div className="max-w-2xl mx-auto space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <div className="flex items-center gap-2 text-sm text-content-muted">
          <span className={`inline-flex items-center gap-1 ${timeLeft <= 10 ? 'text-danger font-bold' : ''}`}><Clock size={14} /> {timeLeft}ث</span>
          <span>{index + 1} / {total}</span>
        </div>
      </div>

      <Card variant="elevated" className="p-6 space-y-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-content">
            <span className="font-bold">{patient.name}</span>
            <span className="text-xs bg-surface-soft text-content-subtle px-2 py-0.5 rounded">{patient.bed}</span>
          </div>
          <div className="text-xs text-content-subtle">{patient.shiftNote || ''}</div>
        </div>
        <p className="text-base font-semibold text-content leading-relaxed">{patient.presentation}</p>

        <div className="grid gap-2">
          {TRIAGE_CASES.categories.map((c) => {
            const chosen = categorized[patient.id] === c.id;
            return (
              <button key={c.id} type="button" disabled={chosen || Object.keys(categorized).length >= total} onClick={() => pick(patient.id, c.id)}
                className={`w-full text-start px-4 py-3 rounded-xl border transition-all ${
                  chosen
                    ? 'bg-brand/10 border-brand text-brand font-bold'
                    : 'border-border text-content-muted hover:bg-surface hover:border-brand/40'
                }`}>
                <span className={`font-semibold ${c.id === 'immediate' ? 'text-danger' : c.id === 'urgent' ? 'text-warn' : 'text-content'}`}>
                  {c.label}
                </span>
                <span className="ml-auto text-[10px] text-content-subtle">{c.hint}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-content-muted border-t border-border pt-3">
          ملاحظة: classifies {patient.presentation.substring(0, 60)}...
        </p>
      </Card>
    </div>
  );
}