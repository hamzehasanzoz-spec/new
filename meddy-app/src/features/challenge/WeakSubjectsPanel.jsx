import React from 'react';
import { Target, Play } from 'lucide-react';
import { Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';

/** WeakSubjectsPanel — أضعف مادتين حسب متوسط جلساتك، مع زر تدريب سريع. */
export default function WeakSubjectsPanel({ weakSubjects, onStartFree }) {
  if (!weakSubjects.length) return null;
  return (
    <Panel className="p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-warn">
          <Target size={13} /> نقاط ضعفك
        </div>
        <span className="text-[11px] text-content-subtle">حسب جلساتك السابقة</span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {weakSubjects.map(({ subject, accuracy, count }) => (
          <div
            key={subject.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-surface-soft/60 p-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-content">{subject.ar}</p>
              <p className="text-[11px] text-content-subtle">
                دقة <span className="nums font-semibold text-warn">{accuracy}%</span>
                <span> · {count} جلسة</span>
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onStartFree(subject)}>
              <Play size={13} /> تدرّب
            </Button>
          </div>
        ))}
      </div>
    </Panel>
  );
}
