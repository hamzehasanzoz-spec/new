import React from 'react';
import { Users, Clock, FileText } from 'lucide-react';
import { SectionHeader, Panel } from '../../components/ui/Page';

/** نظرة عامة — الإحصائيات وأحدث المسجلين في قائمة الانتظار. */
export default function AdminOverview({ stats, waitlist }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-content-muted">طالب مسجل</span>
            <Users size={16} className="text-brand" />
          </div>
          <div className="nums mt-2 text-3xl font-bold text-content">{stats.users}</div>
        </Panel>
        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-content-muted">في قائمة الانتظار</span>
            <Clock size={16} className="text-warn" />
          </div>
          <div className="nums mt-2 text-3xl font-bold text-warn">{stats.waitlist}</div>
        </Panel>
        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-content-muted">ملف ينتظر التدقيق</span>
            <FileText size={16} className="text-danger" />
          </div>
          <div className="nums mt-2 text-3xl font-bold text-danger">{stats.documents}</div>
        </Panel>
      </div>

      <section className="space-y-3">
        <SectionHeader
          icon={Clock}
          title={`قائمة الانتظار (${waitlist.length})`}
          description="أحدث المسجلين في النسخة التجريبية."
        />
        {waitlist.length === 0 ? (
          <Panel className="p-8 text-center text-sm text-content-muted">لا يوجد أحد في قائمة الانتظار.</Panel>
        ) : (
          <Panel className="divide-y divide-border overflow-hidden">
            {waitlist.slice(0, 8).map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-content">{w.name || w.full_name || 'بدون اسم'}</div>
                  <div className="mt-0.5 truncate text-[11px] text-content-subtle" dir="ltr">{w.email}</div>
                </div>
                <span className="shrink-0 text-[11px] text-content-subtle">
                  {w.created_at ? new Date(w.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) : ''}
                </span>
              </div>
            ))}
          </Panel>
        )}
      </section>
    </div>
  );
}
