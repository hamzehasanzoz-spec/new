import React, { useState } from 'react';
import { CalendarDays, Pencil } from 'lucide-react';
import { Panel } from './ui/Page';
import { getExamDate, setExamDate, daysUntilExam } from '../lib/setupPrefs';

/**
 * ExamCountdown — عدّاد شخصي لموعد الامتحان، مخزّن على الجهاز فقط.
 * يذكّر الطالب بموعده الحقيقي بدل أرقام XP المجرّدة.
 */
export default function ExamCountdown() {
  const [date, setDate] = useState(getExamDate);
  const [editing, setEditing] = useState(false);

  const left = daysUntilExam(date);

  const save = (value) => {
    setDate(setExamDate(value));
    setEditing(false);
  };

  if (!date || left === null || left < 0) {
    return (
      <Panel className="flex items-center gap-3 p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-soft text-brand">
          <CalendarDays size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-content">موعد امتحانك</p>
          <p className="text-[11px] text-content-subtle">حدّده لنذكّرك بالوقت المتبقي.</p>
        </div>
        {editing ? (
          <input
            type="date"
            value={date}
            autoFocus
            onChange={(e) => save(e.target.value)}
            onBlur={() => setEditing(false)}
            aria-label="تاريخ الامتحان"
            className="rounded-lg border border-border bg-surface-soft px-2 py-1.5 text-xs text-content"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-bold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
          >
            تحديد
          </button>
        )}
      </Panel>
    );
  }

  return (
    <Panel className="flex items-center gap-3 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
        <CalendarDays size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-content">
          {left === 0 ? 'امتحانك اليوم — بالتوفيق' : `باقٍ ${left} يوماً على امتحانك`}
        </p>
        <p className="text-[11px] text-content-subtle">{new Date(`${date}T00:00:00`).toLocaleDateString('ar')}</p>
      </div>
      {editing ? (
        <input
          type="date"
          value={date}
          autoFocus
          onChange={(e) => save(e.target.value)}
          onBlur={() => setEditing(false)}
          aria-label="تعديل تاريخ الامتحان"
          className="rounded-lg border border-border bg-surface-soft px-2 py-1.5 text-xs text-content"
        />
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="تعديل تاريخ الامتحان"
          className="shrink-0 rounded-lg p-1.5 text-content-subtle transition-colors hover:text-brand"
        >
          <Pencil size={14} />
        </button>
      )}
    </Panel>
  );
}
