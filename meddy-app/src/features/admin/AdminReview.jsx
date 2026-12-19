import React from 'react';
import { Inbox, PartyPopper, FileText } from 'lucide-react';
import { SectionHeader, Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import ReviewQueue from './ReviewQueue';

/** طلبات التدقيق — مراجعة الملفات المرفوعة وقبولها أو رفضها مع المعاينة. */
export default function AdminReview({ pendingDocs, onPreview, onReview }) {
  return (
    <div className="space-y-6">
      <ReviewQueue />

      <section className="space-y-3">
        <SectionHeader
          icon={Inbox}
          title={`ملفات الطلاب المرفوعة (${pendingDocs.length})`}
          description="راجع الملفات واقبلها أو ارفضها."
        />
        {pendingDocs.length === 0 ? (
          <Panel className="p-10 text-center">
            <div className="flex justify-center text-brand"><PartyPopper size={30} /></div>
            <p className="mt-2 text-sm text-content-muted">لا توجد ملفات للتدقيق</p>
          </Panel>
        ) : (
          <div className="space-y-2">
            {pendingDocs.map((doc) => (
              <Panel key={doc.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-content">{doc.filename}</div>
                    <div className="mt-0.5 text-[11px] text-content-subtle">رفعه: {doc.profiles?.full_name || 'غير معروف'}</div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => onPreview(doc)}>
                    معاينة
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => onReview(doc.id, 'approved')}>
                    قبول
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onReview(doc.id, 'rejected')}>
                    رفض
                  </Button>
                </div>
              </Panel>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
