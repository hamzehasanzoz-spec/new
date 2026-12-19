import React from 'react';
import { BookOpen, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { SectionHeader, Panel } from '../../components/ui/Page';

const FACULTIES = [
  { id: 'medicine', label: 'الطب البشري' },
  { id: 'dentistry', label: 'طب الأسنان' },
  { id: 'pharmacy', label: 'الصيدلة' },
  { id: 'step', label: 'مسار STEP' },
];

/** المواد — تصفية حسب الكلية وتعديل/حذف المواد. */
export default function AdminSubjects({
  subjects,
  facultyTab,
  onFacultyChange,
  onEdit,
  onDelete,
}) {
  const visible = subjects.filter((s) => s.faculty_slug === facultyTab);
  return (
    <section className="space-y-4">
      <SectionHeader
        icon={BookOpen}
        title={`المواد (${visible.length})`}
        description="مواد الكلية المختارة حسب السنة الدراسية."
      />

      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface-card p-1">
        {FACULTIES.map((fac) => (
          <button
            key={fac.id}
            type="button"
            onClick={() => onFacultyChange(fac.id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              facultyTab === fac.id
                ? 'bg-brand/10 text-brand'
                : 'text-content-muted hover:bg-surface-soft hover:text-content'
            }`}
          >
            {fac.label}
          </button>
        ))}
      </div>

      <a
        href="/curriculum-template.html"
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-card p-4 transition-colors hover:border-brand/30"
      >
        <span className="text-sm text-content-muted">
          قالب المنهاج: ابنِ مواد الكليات والسنوات ثم صدّرها JSON لرفعها إلى النظام.
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand">
          فتح القالب <ExternalLink size={13} />
        </span>
      </a>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-border bg-surface-soft/60 text-[11px] uppercase tracking-wide text-content-subtle">
              <tr>
                <th className="px-4 py-2.5 font-semibold">اسم المادة</th>
                <th className="px-4 py-2.5 font-semibold">السنة الدراسية</th>
                <th className="px-4 py-2.5 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-surface-soft/50">
                  <td className="px-4 py-3 font-medium text-content">{s.name}</td>
                  <td className="px-4 py-3 text-xs text-content-muted">السنة {s.year}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(s)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <Pencil size={12} /> تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(s.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                      >
                        <Trash2 size={12} /> حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan="3" className="px-4 py-10 text-center text-sm text-content-muted">لا توجد مواد مضافة لهذه الكلية بعد.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </section>
  );
}
