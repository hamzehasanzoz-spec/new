import React from 'react';
import { Users, Pencil, Trash2 } from 'lucide-react';
import { SectionHeader, Panel, Badge } from '../../components/ui/Page';

/** الطلاب — جدول الحسابات مع تعديل الصلاحية/السنة وحذف. */
export default function AdminStudents({ users, onEdit, onDelete }) {
  return (
    <section className="space-y-3">
      <SectionHeader
        icon={Users}
        title={`الطلاب (${users.length})`}
        description="تعديل الصلاحيات والسنة الدراسية لكل طالب."
      />
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-border bg-surface-soft/60 text-[11px] uppercase tracking-wide text-content-subtle">
              <tr>
                <th className="px-4 py-2.5 font-semibold">الاسم</th>
                <th className="px-4 py-2.5 font-semibold">الإيميل</th>
                <th className="px-4 py-2.5 font-semibold">الكلية</th>
                <th className="px-4 py-2.5 font-semibold">السنة</th>
                <th className="px-4 py-2.5 font-semibold">الصلاحية</th>
                <th className="px-4 py-2.5 font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-surface-soft/50">
                  <td className="px-4 py-3 font-medium text-content">{u.full_name || 'غير مكتمل'}</td>
                  <td className="px-4 py-3 text-xs text-content-muted" dir="ltr">{u.email}</td>
                  <td className="px-4 py-3 text-xs text-content-muted">{u.faculty_name || 'غير محدد'}</td>
                  <td className="px-4 py-3 text-xs text-content-muted">السنة {u.year || '-'}</td>
                  <td className="px-4 py-3">
                    <Badge tone={u.role === 'admin' ? 'brand' : 'neutral'}>{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(u)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <Pencil size={12} /> تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(u.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                      >
                        <Trash2 size={12} /> حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-sm text-content-muted">لا يوجد طلاب مسجلون بعد.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </section>
  );
}
