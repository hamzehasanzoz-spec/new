import React from 'react';
import { Pause, Play } from 'lucide-react';
import Button from '../../components/ui/Button';
import { Page, Panel } from '../../components/ui/Page';
import { formatClock } from '../../lib/formatClock';

/** شاشة الإيقاف المؤقت مع الوقت المتبقي وإجراءي الإلغاء والاستئناف. */
export default function ExamPaused({ timeLeft, onReset, onResume }) {
  return (
    <Page width="narrow">
      <Panel className="p-8 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface-soft text-brand">
          <Pause size={30} />
        </div>
        <h1 className="text-2xl font-bold text-content mb-2">الامتحان متوقف</h1>
        <p className="text-content-muted text-sm mb-8">
          الوقت المتبقي: <span className="font-mono font-bold text-brand">{formatClock(timeLeft)}</span>
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={onReset} className="px-6">
            إلغاء
          </Button>
          <Button variant="primary" onClick={onResume} className="px-8">
            <Play size={18} />{' استئناف'}
          </Button>
        </div>
      </Panel>
    </Page>
  );
}
