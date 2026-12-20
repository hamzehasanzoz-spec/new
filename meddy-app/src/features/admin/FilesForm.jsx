import React from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { FILE_KINDS, LICENSES } from './contentStore';
import { toast } from '../../lib/toast';
import { formatSize } from './adminFormat';

/**
 * نموذج إضافة ملف إلى المكتبة: عنوان + مادة + نوع + ترخيص + رابط أو ملف محلي (حتى 4MB).
 */
export default function FilesForm({ form, setForm, subjects, isAdmin, busy, submit }) {
  const pickFile = (file) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error('الحد الأقصى 4MB للملفات المحلية');
      return;
    }
    const kind = file.type.startsWith('image/') ? 'image' : file.type.includes('pdf') ? 'pdf' : 'doc';
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({
        ...f,
        title: f.title || file.name,
        kind,
        dataUrl: String(reader.result || ''),
        size: file.size,
        offline: true,
      }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <Panel className="p-5">
      <h2 className="text-sm font-bold text-content">إضافة إلى المكتبة</h2>
      <p className="mt-0.5 text-xs text-content-muted">
        {isAdmin ? 'يُنشر مباشرة بعد الإضافة.' : 'يُرسل للمراجعة قبل الظهور للطلاب.'}
      </p>
      <form onSubmit={submit} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <Field label="العنوان">
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="مثال: ملزمة القلب والأوعية"
              className="form-control"
            />
          </Field>
        </div>
        <Field label="المادة">
          <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="form-control">
            <option value="">اختر المادة…</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar} · {s.unitLabel}</option>)}
          </select>
        </Field>
        <Field label="النوع">
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="form-control">
            {Object.entries(FILE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </Field>
        <Field label="الترخيص">
          <select value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} className="form-control">
            {LICENSES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </Field>
        <Field label="رابط خارجي (اختياري)">
          <input
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            placeholder="https://…"
            dir="ltr"
            className="form-control"
          />
        </Field>

        <div className="md:col-span-2">
          <span className="mb-1 block text-xs font-semibold text-content-muted">أو اختر ملفاً (PDF / صورة / مستند — حتى 4MB)</span>
          <input
            type="file"
            accept=".pdf,image/*,.doc,.docx,.txt"
            onChange={(e) => pickFile(e.target.files?.[0])}
            aria-label="ملف المكتبة"
            className="block w-full text-xs text-content-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-white"
          />
          {form.dataUrl && (
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-accent">
              <CheckCircle2 size={12} /> تم تجهيز الملف · {formatSize(form.size)}
            </span>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-content-muted">
          <input
            type="checkbox"
            checked={form.offline}
            onChange={(e) => setForm({ ...form, offline: e.target.checked })}
            className="accent-brand"
          />
          حفظ للاستخدام دون اتصال
        </label>

        <div className="flex justify-end md:col-span-2">
          <Button variant="primary" size="sm" type="submit" disabled={busy}>
            <Plus size={15} /> {isAdmin ? 'إضافة للمكتبة' : 'إرسال للمراجعة'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-content-muted">{label}</span>
      {children}
    </label>
  );
}
