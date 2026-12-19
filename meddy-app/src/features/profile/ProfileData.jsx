import React, { useEffect, useState } from 'react';
import {
  CloudUpload, Download, Upload, RotateCcw, CheckCircle2, Trash2, Database,
} from 'lucide-react';
import { Panel } from '../../components/ui/Page';
import { toast, confirmDialog } from '../../lib/toast';
import { resetLocalProgress } from '../../lib/resetLocal';
import { exportLocalData, downloadJson } from '../../lib/exportData';
import { parseExport, restoreExport, IMPORT_ERRORS } from '../../lib/importData';
import { outboxSize } from '../../lib/outbox';
import { flushLessonQueue } from '../learn/sync';
import { listSubjectPacks, removeSubjectPack } from '../../content/library';
import { track } from '../../lib/analytics';

/**
 * ProfileData — المزامنة، حزم المحتوى دون اتصال، نسخ البيانات الاحتياطية،
 * وإعادة ضبط التقدّم المحلي. كل الإجراءات هنا محلية إلا زر المزامنة.
 */
export default function ProfileData({ session }) {
  const [pendingSync, setPendingSync] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [packs, setPacks] = useState(() => listSubjectPacks());

  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) {
      setPendingSync(0);
      return undefined;
    }
    const refresh = () => setPendingSync(outboxSize(uid));
    refresh();
    window.addEventListener('meddy-progress-change', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('meddy-progress-change', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [session?.user?.id]);

  const handleRemovePack = async (subjectId) => {
    await removeSubjectPack(subjectId);
    setPacks(listSubjectPacks());
    toast.info('أُزيلت الحزمة من هذا الجهاز');
  };

  const handleFlushSync = async () => {
    const uid = session?.user?.id;
    if (!uid || syncing) return;
    setSyncing(true);
    try {
      const { sent, left } = await flushLessonQueue(uid);
      setPendingSync(left);
      track('sync_flush', { sent, left });
      if (sent > 0 && left === 0) toast.success('تمت مزامنة نتائجك');
      else if (sent > 0) toast.success(`أُرسلت ${sent} وبقي ${left}`);
      else toast.error('تعذّرت المزامنة الآن');
    } finally {
      setSyncing(false);
    }
  };

  const handleResetProgress = async () => {
    if (!(await confirmDialog(
      'سيُمسح تقدّمك على هذا الجهاز: XP، السلسلة، المراجعة، والأخطاء. حسابك يبقى كما هو.\n\nهل تريد المتابعة؟',
    ))) return;
    const { ok } = resetLocalProgress();
    track('progress_reset', { ok });
    if (!ok) {
      toast.error('تعذّر مسح بعض البيانات');
      return;
    }
    toast.success('أُعيد ضبط التقدّم');
    setTimeout(() => {
      try { window.location.reload(); } catch {}
    }, 450);
  };

  const handleExportData = () => {
    const payload = exportLocalData();
    const ok = downloadJson(payload, `meddy-buddy-${payload.exportedAt.slice(0, 10)}.json`);
    track('data_export', { ok });
    if (ok) toast.success('نزّلنا نسخة من بياناتك');
    else toast.error('تعذّر إنشاء الملف');
  };

  const handleRestoreFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    let text = '';
    try {
      text = await file.text();
    } catch {
      toast.error('تعذّرت قراءة الملف');
      return;
    }
    const parsed = parseExport(text);
    if (!parsed.ok) {
      track('data_restore', { ok: false, reason: parsed.reason });
      toast.error(IMPORT_ERRORS[parsed.reason] || 'ملف غير صالح');
      return;
    }
    if (!(await confirmDialog('سيستبدل هذا الملف تقدّمك الحالي على هذا الجهاز. متابعة؟'))) return;
    const res = restoreExport(parsed.data);
    track('data_restore', { ok: res.ok });
    if (!res.ok) {
      toast.error('تعذّرت الاستعادة');
      return;
    }
    toast.success('استُعيدت بياناتك');
    setTimeout(() => {
      try { window.location.reload(); } catch {}
    }, 450);
  };

  return (
    <div className="space-y-4">
      <Panel className="p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-content">
          <CloudUpload size={17} className="text-brand" /> المزامنة والمحتوى دون اتصال
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-content-muted">
          نتائج الجلسات تُحفظ على جهازك أولاً، وتُرفع تلقائياً حين يعود الاتصال.
        </p>

        <div className="mt-4 space-y-3">
          {pendingSync > 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3">
              <CloudUpload size={18} className="shrink-0 text-warn-ink" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-content">نتائج بانتظار المزامنة</div>
                <div className="text-xs text-content-subtle" role="status">
                  {pendingSync} جلسة لم تُرفع بعد
                </div>
              </div>
              <button
                type="button"
                onClick={handleFlushSync}
                disabled={syncing}
                className="shrink-0 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-content transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:opacity-50"
              >
                {syncing ? 'جارٍ…' : 'أرسل الآن'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-soft px-4 py-3 text-xs text-content-muted">
              <CheckCircle2 size={16} className="shrink-0 text-accent-ink" aria-hidden="true" />
              لا توجد نتائج بانتظار المزامنة.
            </div>
          )}

          {packs.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-content">محتوى دون اتصال</div>
                <span className="text-[11px] text-content-subtle nums">
                  {packs.reduce((sum, pack) => sum + pack.count, 0)} سؤال
                </span>
              </div>
              {packs.map((pack) => (
                <div key={pack.subjectId} className="flex items-center gap-2 rounded-lg bg-surface-soft px-3 py-2">
                  <CheckCircle2 size={15} className="shrink-0 text-accent-ink" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-content">
                      {pack.title || pack.subjectId}
                    </div>
                    <div className="text-[11px] text-content-subtle nums">{pack.count} سؤال</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePack(pack.subjectId)}
                    className="shrink-0 rounded-md p-1.5 text-content-subtle transition-colors hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
                    aria-label={`إزالة حزمة ${pack.title || pack.subjectId}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <Panel className="p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-content">
          <Database size={17} className="text-brand" /> نسخة احتياطية
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-content-muted">
          نزّل ملف JSON يحتوي تقدّمك ومراجعتك، أو استعده على جهاز آخر. الملف يبقى على جهازك.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportData}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-soft px-4 py-2.5 text-xs font-semibold text-content-muted transition-colors hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            <Download size={15} /> تنزيل نسخة من بياناتي (JSON)
          </button>
          <label className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface-soft px-4 py-2.5 text-xs font-semibold text-content-muted transition-colors hover:text-content focus-within:ring-2 focus-within:ring-brand/30">
            <Upload size={15} /> استعادة من نسخة
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleRestoreFile}
            />
          </label>
        </div>
      </Panel>

      <Panel className="p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-content">
          <RotateCcw size={17} className="text-danger-ink" /> إعادة الضبط
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-content-muted">
          يمسح التقدّم المحلي فقط: XP، السلسلة، المراجعة، والأخطاء. حسابك وبياناتك السحابية تبقى كما هي.
        </p>
        <button
          type="button"
          onClick={handleResetProgress}
          className="mt-4 flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-right transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
        >
          <RotateCcw size={18} className="shrink-0 text-danger-ink" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-danger-ink">إعادة ضبط التقدّم</span>
            <span className="block text-xs text-content-subtle">لا يمكن التراجع — صدّر نسخة أولاً إن أردت</span>
          </span>
        </button>
      </Panel>
    </div>
  );
}
