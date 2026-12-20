import React from 'react';
import { Plus } from 'lucide-react';
import { Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { QUESTION_TYPES, LICENSES } from './contentStore';

export const EMPTY_FORM = {
  subjectId: '', topic: '', type: 'mcq', stem: '', options: ['', '', '', ''], answer: 0,
  explanation: '', source: '', license: 'مصدر داخلي',
};

/**
 * نموذج إضافة سؤال جديد — يُحفظ كمسودة، ثم يُرسل للمراجعة، ثم يُنشر.
 * الحالة والعنوان في CoverageDashboard؛ هذا عرض بحت.
 */
export default function CoverageForm({ form, setForm, subjectOptions, submit }) {
  return (
    <Panel className="p-5">
      <h2 className="text-sm font-bold text-content">سؤال جديد</h2>
      <p className="mt-0.5 text-xs text-content-muted">يُحفظ كمسودة، ثم يُرسل للمراجعة، ثم يُنشر.</p>
      <form onSubmit={submit} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="المادة">
          <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="form-control">
            <option value="">اختر المادة…</option>
            {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="المحور / الموضوع">
          <input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="مثال: Stroke" className="form-control" />
        </Field>
        <Field label="النوع">
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="form-control">
            {Object.entries(QUESTION_TYPES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </Field>
        <Field label="الترخيص">
          <select value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} className="form-control">
            {LICENSES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </Field>

        <div className="md:col-span-2">
          <Field label="نص السؤال">
            <textarea rows="2" value={form.stem} onChange={(e) => setForm({ ...form, stem: e.target.value })} className="form-control" />
          </Field>
        </div>

        {form.type === 'tf' ? (
          <Field label="الإجابة الصحيحة">
            <select value={form.answer} onChange={(e) => setForm({ ...form, answer: Number(e.target.value) })} className="form-control">
              <option value={0}>صح</option>
              <option value={1}>خطأ</option>
            </select>
          </Field>
        ) : (
          <div className="md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-content-muted">الخيارات — اختر الصحيح</span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {form.options.map((opt, i) => (
                <label key={i} className="flex items-center gap-2 rounded-lg border border-border bg-surface-soft px-2.5 py-1.5">
                  <input
                    type="radio"
                    name="correct"
                    checked={form.answer === i}
                    onChange={() => setForm({ ...form, answer: i })}
                    className="accent-brand"
                    aria-label={`الخيار ${i + 1} صحيح`}
                  />
                  <input
                    value={opt}
                    onChange={(e) => {
                      const options = form.options.slice();
                      options[i] = e.target.value;
                      setForm({ ...form, options });
                    }}
                    placeholder={`الخيار ${i + 1}`}
                    aria-label={`نص الخيار ${i + 1}`}
                    className="w-full rounded bg-transparent text-sm text-content outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        <Field label="الشرح">
          <input value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} className="form-control" />
        </Field>
        <Field label="المصدر">
          <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="كتاب/مرجع + صفحة" className="form-control" />
        </Field>

        <div className="flex justify-end md:col-span-2">
          <Button variant="primary" size="sm" type="submit"><Plus size={15} /> حفظ كمسودة</Button>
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
