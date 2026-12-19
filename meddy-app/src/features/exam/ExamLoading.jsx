import React from 'react';
import { Clock } from 'lucide-react';
import { Page, Panel } from '../../components/ui/Page';
import Skeleton from '../../components/ui/Skeleton';

export default function ExamLoading() {
  return (
    <Page width="narrow">
      <Panel className="p-8 text-center">
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10">
            <Clock size={20} className="animate-spin text-brand" />
          </div>
          <h1 className="text-xl font-bold text-content">تحضير الامتحان...</h1>
        </div>
        <Skeleton variant="text" count={3} className="mx-auto max-w-md" />
      </Panel>
    </Page>
  );
}
