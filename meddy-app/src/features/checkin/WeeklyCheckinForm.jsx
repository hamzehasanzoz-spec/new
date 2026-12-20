import React from 'react';
import {
  BarChart2, Save, X, Check,
} from 'lucide-react';
import {
  Page, PageHeader, Panel,
} from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { getCurrentWeekStart, formatWeek } from '../../lib/weeklyCheckin';
import { MOODS } from './checkinMeta';

/** نموذج التقرير الأسبوعي: ساعات الدراسة، الأسئلة، المواد، الحالة النفسية، والإنجاز/التحدي. */
export default function WeeklyCheckinForm({
  form, upd, toggleSubject, subjectOptions, saving, onCancel, onSubmit,
}) {
  return (
    <Page width="narrow">
      <PageHeader
        icon={BarChart2}
        title={`تقرير أسبوع ${formatWeek(getCurrentWeekStart())}`}
        description="خصص دقيقتين لتقييم تقدمك قبل بدء الأسبوع القادم."
        actions={(
          <Button variant="outline" size="sm" onClick={onCancel}>
            <X size={14} /> إلغاء
          </Button>
        )}
      />

      <Panel className="space-y-5 p-5 sm:p-6">
        <Field label="كم ساعة درست هذا الأسبوع؟">
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="مثال: 25"
            value={form.hours_studied}
            onChange={(e) => upd('hours_studied', e.target.value)}
            className="form-control"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="عدد الأسئلة">
            <input
              type="number"
              min="0"
              placeholder="100"
              value={form.questions_attempted}
              onChange={(e) => upd('questions_attempted', e.target.value)}
              className="form-control"
            />
          </Field>
          <Field label="منها صحيحة">
            <input
              type="number"
              min="0"
              placeholder="70"
              value={form.questions_correct}
              onChange={(e) => upd('questions_correct', e.target.value)}
              className="form-control"
            />
          </Field>
        </div>

        {subjectOptions.length > 0 && (
          <Field label="المواد التي درستها">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {subjectOptions.map((s) => {
                const active = form.subjects_studied.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSubject(s)}
                    className={`rounded-lg border px-3 py-2.5 text-xs font-semibold text-right transition-colors ${
                      active
                        ? 'border-brand/30 bg-brand/10 text-brand'
                        : 'border-border bg-surface-soft text-content-muted hover:border-brand/30'
                    }`}
                  >
                    {active && <Check size={12} className="mr-1 inline" />}{s}
                  </button>
                );
              })}
            </div>
          </Field>
        )}

        <Field label="كيف كانت حالتك النفسية؟">
          <div className="grid grid-cols-4 gap-2">
            {MOODS.map((m) => {
              const active = form.mood === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => upd('mood', m.value)}
                  className={`rounded-lg border p-3 text-center transition-colors ${
                    active
                      ? 'border-brand/30 bg-brand/10'
                      : 'border-border bg-surface-soft hover:border-brand/30'
                  }`}
                >
                  <div className="flex justify-center"><m.Icon size={26} strokeWidth={2} /></div>
                  <div className={`mt-1 text-xs ${active ? 'font-semibold text-brand' : 'text-content-muted'}`}>
                    {m.value}
                  </div>
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="ما أهم إنجاز هذا الأسبوع؟ (اختياري)">
          <textarea
            rows={2}
            placeholder="مثال: أنهيت فصل Cardiology كاملاً"
            value={form.achievements}
            onChange={(e) => upd('achievements', e.target.value)}
            className="form-control resize-y"
          />
        </Field>

        <Field label="ما أكبر تحدي واجهته؟ (اختياري)">
          <textarea
            rows={2}
            placeholder="مثال: التشتت أثناء مراجعة الفارماكولوجي"
            value={form.challenges}
            onChange={(e) => upd('challenges', e.target.value)}
            className="form-control resize-y"
          />
        </Field>

        <div className="flex gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={onCancel} className="flex-1">
            إلغاء
          </Button>
          <Button variant="primary" size="sm" onClick={onSubmit} disabled={saving} loading={saving} className="flex-[2]">
            <Save size={15} /> حفظ التقرير
          </Button>
        </div>
      </Panel>
    </Page>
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
