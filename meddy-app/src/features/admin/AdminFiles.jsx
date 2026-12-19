import React from 'react';
import { FileText } from 'lucide-react';
import { SectionHeader, Panel, Badge } from '../../components/ui/Page';

/** كل الملفات — جدول الملفات المرفوعة وحالتها مع المعاينة. */
export default function AdminFiles({ docs, onPreview }) {
  return (
    <section className="space-y-3">
      <SectionHeader
        icon={FileText}
        title={`كل الملفات (${docs.length})`}
        description="الملفات المرفوعة من الطلاب وحالة مراجعتها."
      />
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-border bg-surface-soft/60 text-[11px] uppercase tracking-wide text-content-subtle">
              <tr>
                <th className="px-4 py-2.5 font-semibold">اسم الملف</th>
                <th className="px-4 py-2.5 font-semibold">الطالب</th>
                <th className="px-4 py-2.5 font-semibold">الحالة</th>
                <th className="px-4 py-2.5 font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {docs.map((d) => (
                <tr key={d.id} className="transition-colors hover:bg-surface-soft/50">
                  <td className="px-4 py-3 font-medium text-content">{d.filename}</td>
                  <td className="px-4 py-3 text-xs text-content-muted">{d.profiles?.full_name || 'غير معروف'}</td>
                  <td className="px-4 py-3">
                    <Badge tone={d.status === 'approved' ? 'success' : d.status === 'rejected' ? 'danger' : 'warn'}>
                      {d.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onPreview(d)}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      معاينة
                    </button>
                  </td>
                </tr>
              ))}
              {docs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-4 py-10 text-center text-sm text-content-muted">لا توجد ملفات مرفوعة بعد.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </section>
  );
}
