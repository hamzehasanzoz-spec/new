import React from 'react';
import {
  Trash2, Trophy, AlertTriangle,
} from 'lucide-react';
import { Panel, Badge } from '../../components/ui/Page';
import { computeAccuracy, formatWeek } from '../../lib/weeklyCheckin';
import { MOODS } from './checkinMeta';

/** بطاقة أسبوع واحد: الدقة والاتجاه، الإحصاءات، المواد، وأبرز إنجاز/تحدٍّ. */
export default function WeeklyReportCard({ report: r, trend, onDelete }) {
  const accuracy = computeAccuracy(r);
  const moodData = MOODS.find((m) => m.value === r.mood) || MOODS[1];

  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-content">
            أسبوع {formatWeek(r.week_start)}
          </div>
          <div className={`mt-0.5 flex items-center gap-1 text-xs ${moodData.color}`}>
            <moodData.Icon size={14} /> {r.mood}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {trend && (
            <span className={`inline-flex items-center gap-1 text-xs font-bold ${trend.color}`}>
              <trend.Icon size={13} /> {trend.text}
            </span>
          )}
          <button
            type="button"
            onClick={() => onDelete(r.id)}
            aria-label="حذف التقرير"
            className="rounded-md p-1.5 text-content-subtle transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        <MiniStat label="ساعات" value={r.hours_studied} tone="text-brand" />
        <MiniStat label="أسئلة" value={r.questions_attempted} tone="text-warn" />
        <MiniStat label="صحيحة" value={r.questions_correct} tone="text-accent" />
        <MiniStat
          label="الدقة"
          value={`${accuracy}%`}
          tone={accuracy >= 70 ? 'text-accent' : accuracy >= 50 ? 'text-warn' : 'text-danger'}
        />
      </div>

      {r.subjects_studied?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.subjects_studied.map((s) => (
            <Badge key={s} tone="brand">{s}</Badge>
          ))}
        </div>
      )}

      {(r.achievements || r.challenges) && (
        <div className="mt-3 space-y-2">
          {r.achievements && (
            <div className="flex items-start gap-2 rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-accent">
              <Trophy size={13} className="mt-0.5 shrink-0" /> <span>{r.achievements}</span>
            </div>
          )}
          {r.challenges && (
            <div className="flex items-start gap-2 rounded-lg border border-warn/20 bg-warn/10 px-3 py-2 text-xs text-warn">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" /> <span>{r.challenges}</span>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

function MiniStat({ label, value, tone }) {
  return (
    <div className="rounded-lg bg-surface-soft p-2.5 text-center">
      <div className={`nums text-lg font-bold ${tone}`}>{value}</div>
      <div className="mt-0.5 text-[11px] text-content-subtle">{label}</div>
    </div>
  );
}
