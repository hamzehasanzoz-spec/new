import React from 'react';
import {
  BarChart2, Plus, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel,
} from './ui/Page';
import Button from './ui/Button';
import EmptyState from './ui/EmptyState';
import { SkeletonList } from './ui/Skeleton';
import useWeeklyCheckin from '../features/checkin/useWeeklyCheckin';
import WeeklyCheckinForm from '../features/checkin/WeeklyCheckinForm';
import WeeklyReportCard from '../features/checkin/WeeklyReportCard';

export default function WeeklyCheckin({ session, profile }) {
  const {
    stage, setStage, loading, saving, reports, currentWeekDone, form,
    upd, toggleSubject, handleSubmit, handleDelete, getTrend,
  } = useWeeklyCheckin({ session });

  if (stage === 'form') {
    return (
      <WeeklyCheckinForm
        form={form}
        upd={upd}
        toggleSubject={toggleSubject}
        subjectOptions={profile?.target_subjects || []}
        saving={saving}
        onCancel={() => setStage('list')}
        onSubmit={handleSubmit}
      />
    );
  }

  return (
    <Page width="narrow">
      <PageHeader
        icon={BarChart2}
        title="التقرير الأسبوعي"
        description="سجّل تقدمك أسبوعياً لترى صورة واضحة عن أدائك."
        actions={!currentWeekDone && (
          <Button variant="primary" size="sm" onClick={() => setStage('form')}>
            <Plus size={14} /> إضافة تقرير
          </Button>
        )}
      />

      {currentWeekDone ? (
        <div className="flex items-center gap-2 rounded-lg border border-accent/25 bg-accent/10 px-4 py-2.5 text-sm font-semibold text-accent">
          <CheckCircle2 size={16} /> سجّلت تقرير هذا الأسبوع.
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-warn/30 bg-warn/10 px-4 py-2.5 text-sm font-semibold text-warn">
          <AlertTriangle size={16} /> لم تُسجّل تقرير هذا الأسبوع بعد.
        </div>
      )}

      <section className="space-y-3">
        <SectionHeader
          icon={BarChart2}
          title={`سجل الأسابيع (${reports.length})`}
          description="آخر 12 أسبوعاً."
        />

        {loading ? (
          <SkeletonList count={2} />
        ) : reports.length === 0 ? (
          <Panel className="p-10">
            <EmptyState
              icon={BarChart2}
              title="لا توجد تقارير بعد"
              description="ابدأ بتسجيل أسبوعك الأول لترى تطورك مع الوقت."
              className="mx-auto max-w-md"
              imageSize={56}
            />
          </Panel>
        ) : (
          <div className="space-y-3">
            {reports.map((r, idx) => (
              <WeeklyReportCard
                key={r.id}
                report={r}
                trend={getTrend(idx)}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </Page>
  );
}
