import React from 'react';
import { ProgressBar } from '../../components/ui/Page';
import { QUESTION_TYPES } from './contentStore';

const TYPE_ORDER = ['mcq', 'tf', 'term', 'matching', 'case'];

/** تفاصيل محاور المادة داخل جدول التغطية (نوع الأسئلة + التغطية لكل محور). */
export default function SubjectDetails({ subject }) {
  const types = TYPE_ORDER
    .map((t) => [t, subject.types[t] || 0])
    .filter(([, c]) => c > 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {types.length === 0
          ? <span className="text-[11px] text-content-subtle">لا أسئلة بعد</span>
          : types.map(([type, count]) => (
            <span key={type} className="rounded-md border border-border bg-surface-card px-2 py-0.5 text-[11px] text-content-muted">
              {QUESTION_TYPES[type] || type} <b className="nums text-content">{count}</b>
            </span>
          ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface-card">
        <table className="w-full text-right text-[11px]">
          <thead className="bg-surface-soft/60 text-content-muted">
            <tr>
              <th className="px-3 py-2 font-semibold">المحور</th>
              <th className="px-3 py-2 font-semibold">مطلوب</th>
              <th className="px-3 py-2 font-semibold">مؤلف</th>
              <th className="px-3 py-2 font-semibold">منشور</th>
              <th className="w-40 px-3 py-2 font-semibold">التغطية</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {subject.topics.map((t) => (
              <tr key={t.topic}>
                <td className="px-3 py-2 text-content">{t.topic}</td>
                <td className="nums px-3 py-2 text-content-muted">{t.required}</td>
                <td className="nums px-3 py-2 text-content-muted">{t.authored}</td>
                <td className="nums px-3 py-2 text-accent">{t.published}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <ProgressBar value={t.pct} className="flex-1" />
                    <span className="nums w-8 text-left text-content-subtle">{t.pct}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
