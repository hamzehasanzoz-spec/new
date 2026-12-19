import React from 'react';
import { Zap, BookOpen, Puzzle, ChevronDown } from 'lucide-react';
import { SectionHeader, Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { buildRapidActivity, buildMatchActivity } from '../learn/sessions';

/** PracticePanel — تدريب حر وأنشطة سريعة (سرعة/مطابقة) بلا قلوب. */
export default function PracticePanel({
  subjects,
  practiceSubject,
  onPracticeChange,
  onStartFree,
  onStartActivity,
}) {
  if (!subjects.length || !practiceSubject) return null;
  return (
    <section className="space-y-3">
      <SectionHeader
        icon={Zap}
        title="تدريب حر وأنشطة"
        description="بدون قلوب — اختر مادة ثم ابدأ."
      />
      <Panel className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 items-center gap-2">
            <span className="shrink-0 text-xs font-semibold text-content-muted">المادة</span>
            <div className="relative min-w-0 flex-1 lg:max-w-xs">
              <select
                value={practiceSubject.id}
                onChange={(e) => onPracticeChange(e.target.value)}
                className="w-full appearance-none rounded-lg border border-border bg-surface-soft px-3 py-2 pl-8 text-sm text-content"
              >
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-content-subtle" />
            </div>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onStartFree(practiceSubject)}>
              <BookOpen size={14} /> تدريب حر
            </Button>
            <Button variant="outline" size="sm" disabled={!buildRapidActivity(practiceSubject)} onClick={() => onStartActivity(practiceSubject, 'rapid')}>
              <Zap size={14} /> سرعة
            </Button>
            <Button variant="outline" size="sm" disabled={!buildMatchActivity(practiceSubject)} onClick={() => onStartActivity(practiceSubject, 'match')}>
              <Puzzle size={14} /> مطابقة
            </Button>
          </div>
        </div>
      </Panel>
    </section>
  );
}
