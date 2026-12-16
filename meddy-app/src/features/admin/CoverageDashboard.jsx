import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Plus, ChevronDown, AlertTriangle, CheckCircle2, Send, X, FileText, Layers,
} from 'lucide-react';
import {
  Page, PageHeader, Panel, Badge, ProgressBar,
} from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { FACULTIES } from '../../content/curriculum';
import { buildCoverage, REQUIRED_PER_SUBJECT } from './coverage';
import {
  addQuestion, getQuestions, setQuestionStatus, CONTENT_EVENT,
  QUESTION_TYPES, STATUS_LABELS, LICENSES,
} from './contentStore';
import { toast } from '../../lib/toast';

const EMPTY_FORM = {
  subjectId: '', topic: '', type: 'mcq', stem: '', options: ['', '', '', ''], answer: 0,
  explanation: '', source: '', license: 'مصدر داخلي',
};

const TYPE_ORDER = ['mcq', 'tf', 'term', 'matching', 'case'];

export default function CoverageDashboard() {
  const [faculty, setFaculty] = useState('medicine');
  const [openUnit, setOpenUnit] = useState(null);
  const [openSubject, setOpenSubject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [questions, setQuestions] = useState(() => getQuestions());

  useEffect(() => {
    const refresh = () => setQuestions(getQuestions());
    window.addEventListener(CONTENT_EVENT, refresh);
    return () => window.removeEventListener(CONTENT_EVENT, refresh);
  }, []);

  const coverage = useMemo(() => buildCoverage(faculty), [faculty, questions]);

  useEffect(() => {
    if (coverage.units.length && !coverage.units.some((u) => u.id === openUnit)) {
      setOpenUnit(coverage.units[0].id);
    }
  }, [coverage.units, openUnit]);

  const subjectOptions = useMemo(() => {
    const out = [];
    coverage.units.forEach((u) => (u.subjects || []).forEach((s) => out.push({
      id: s.id,
      label: `${s.ar} — ${u.year ? `السنة ${u.year}` : u.title}`,
    })));
    return out;
  }, [coverage.units]);

  const unit = coverage.units.find((u) => u.id === openUnit) || coverage.units[0];

  const submit = (e) => {
    e.preventDefault();
    if (!form.subjectId || !form.stem.trim()) {
      toast.error('اختر المادة واكتب نص السؤال');
      return;
    }
    const options = form.type === 'tf' ? ['صح', 'خطأ'] : form.options.map((o) => o.trim()).filter(Boolean);
    if (form.type !== 'tf' && options.length < 2) {
      toast.error('أضف خيارين على الأقل');
      return;
    }
    addQuestion({ ...form, options, answer: Math.min(form.answer, options.length - 1) });
    setForm(EMPTY_FORM);
    setShowForm(false);
    toast.success('حُفظ السؤال كمسودة — أرسله للمراجعة ثم انشره');
  };

  const pending = questions.filter((q) => q.status === 'draft' || q.status === 'review');

  return (
    <Page>
      <PageHeader
        icon={BarChart3}
        title="لوحة التغطية"
        description={`المطلوب ${REQUIRED_PER_SUBJECT} سؤالاً لكل مادة. التغطية تُحدَّث تلقائياً بعد النشر.`}
        actions={(
          <Button variant={showForm ? 'outline' : 'primary'} size="sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? <X size={15} /> : <Plus size={15} />} {showForm ? 'إغلاق' : 'إضافة سؤال'}
          </Button>
        )}
      />

      {/* اختيار الكلية */}
      <div className="flex flex-wrap items-center gap-2">
        {FACULTIES.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => { setFaculty(f.id); setOpenUnit(null); setOpenSubject(null); }}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
              faculty === f.id
                ? 'border-brand/30 bg-brand/10 text-brand'
                : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* ملخص */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="المواد" value={coverage.totals.subjects} icon={Layers} />
        <Metric label="المنشور" value={coverage.totals.published} icon={CheckCircle2} tone="text-accent" />
        <Metric label="قيد المراجعة" value={coverage.totals.inReview} icon={Send} tone="text-warn" />
        <Metric label="التغطية" value={`${coverage.totals.pct}%`} icon={BarChart3} tone="text-brand" />
      </div>

      {/* نموذج الإضافة */}
      {showForm && (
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
      )}

      {/* اختيار الوحدة */}
      {coverage.units.length === 0 ? (
        <Panel className="p-10 text-center text-sm text-content-muted">لا توجد مواد لهذه الكلية بعد.</Panel>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {coverage.units.map((u) => (
              <button
                key={`${u.trackId}-${u.id}`}
                type="button"
                onClick={() => { setOpenUnit(u.id); setOpenSubject(null); }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                  openUnit === u.id
                    ? 'border-brand/30 bg-brand/10 text-brand'
                    : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                }`}
              >
                {u.year ? `السنة ${u.year}` : u.title}
                <span className={`nums rounded px-1.5 text-[10px] ${openUnit === u.id ? 'bg-brand/15' : 'bg-surface-soft'}`}>{u.subjects.length}</span>
              </button>
            ))}
          </div>

          {unit && (
            <Panel className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-content">{unit.year ? `السنة ${unit.year}` : unit.title}</h2>
                  <p className="text-xs text-content-muted">
                    {unit.trackLabel && unit.trackLabel !== unit.title ? unit.trackLabel : `${unit.subjects.length} مادة`}
                  </p>
                </div>
                <span className="nums text-xs text-content-muted">
                  {unit.subjects.reduce((a, s) => a + s.published, 0)} منشور / {unit.subjects.reduce((a, s) => a + s.required, 0)} مطلوب
                </span>
              </div>

              {/* جدول الديسكتوب */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-right text-xs">
                  <thead className="bg-surface-soft/60 text-[11px] text-content-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">المادة</th>
                      <th className="px-3 py-2.5 font-semibold">المؤلف</th>
                      <th className="px-3 py-2.5 font-semibold">مراجعة</th>
                      <th className="px-3 py-2.5 font-semibold">منشور</th>
                      <th className="px-3 py-2.5 font-semibold">المصدر</th>
                      <th className="w-48 px-4 py-2.5 font-semibold">التغطية</th>
                      <th className="w-10 px-2 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {unit.subjects.map((s) => {
                      const isOpen = openSubject === s.id;
                      return (
                        <React.Fragment key={s.id}>
                          <tr className="transition-colors hover:bg-surface-soft/40">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-content">{s.ar}</span>
                                {s.pct >= 100
                                  ? <Badge tone="success"><CheckCircle2 size={11} /> مكتمل</Badge>
                                  : <Badge tone="warn"><AlertTriangle size={11} /> فجوة {s.gap}</Badge>}
                              </div>
                              <div className="mt-0.5 text-[11px] text-content-subtle">{s.en}</div>
                            </td>
                            <td className="nums px-3 py-3 text-content-muted">{s.authored}</td>
                            <td className="nums px-3 py-3 text-warn">{s.inReview}</td>
                            <td className="nums px-3 py-3 text-accent">{s.published}</td>
                            <td className="nums px-3 py-3 text-content-muted">{s.sourcePct}%</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <ProgressBar value={s.pct} className="flex-1" />
                                <span className="nums w-9 text-left text-[11px] text-content-muted">{s.pct}%</span>
                              </div>
                            </td>
                            <td className="px-2 py-3">
                              <button
                                type="button"
                                onClick={() => setOpenSubject(isOpen ? null : s.id)}
                                aria-label="تفاصيل المحاور"
                                className="rounded-md p-1 text-content-subtle transition-colors hover:bg-surface-soft hover:text-content"
                              >
                                <ChevronDown size={15} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr>
                              <td colSpan={7} className="bg-surface-soft/40 px-4 py-4">
                                <SubjectDetails subject={s} />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* بطاقات الجوال */}
              <div className="divide-y divide-border md:hidden">
                {unit.subjects.map((s) => {
                  const isOpen = openSubject === s.id;
                  return (
                    <div key={s.id}>
                      <button
                        type="button"
                        onClick={() => setOpenSubject(isOpen ? null : s.id)}
                        className="w-full px-4 py-3 text-right"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-content">{s.ar}</span>
                          <span className="nums text-xs font-bold text-content-muted">{s.pct}%</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <ProgressBar value={s.pct} className="flex-1" />
                          {s.pct >= 100
                            ? <Badge tone="success">مكتمل</Badge>
                            : <Badge tone="warn">فجوة {s.gap}</Badge>}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-content-muted">
                          <span>مؤلف <b className="nums text-content">{s.authored}</b></span>
                          <span>مراجعة <b className="nums text-warn">{s.inReview}</b></span>
                          <span>منشور <b className="nums text-accent">{s.published}</b></span>
                          <span>مصدر <b className="nums text-content">{s.sourcePct}%</b></span>
                        </div>
                      </button>
                      {isOpen && <div className="bg-surface-soft/40 px-4 pb-4"><SubjectDetails subject={s} /></div>}
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}
        </>
      )}

      {/* ملخص العناصر المعلّقة */}
      {pending.length > 0 && (
        <Panel className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-content">
            <FileText size={16} className="text-brand" />
            <span><b className="nums">{pending.length}</b> عنصر بانتظار المراجعة أو النشر</span>
          </div>
          <span className="text-xs text-content-muted">افتح تبويب «المراجعة» لاتخاذ الإجراء.</span>
        </Panel>
      )}
    </Page>
  );
}

function SubjectDetails({ subject }) {
  const types = TYPE_ORDER
    .map((t) => [t, subject.types[t] || 0])
    .filter(([, c]) => c > 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {types.length === 0
          ? <span className="text-[11px] text-content-subtle">لا أسئلة بعد</span>
          : types.map(([type, count]) => (
            <span key={type} className="rounded-md border border-border bg-surface-card px-2 py-0.5 text-[11px] text-content-muted">
              {QUESTION_TYPES[type] || type} <b className="nums text-content">{count}</b>
            </span>
          ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface-card">
        <table className="w-full text-right text-[11px]">
          <thead className="bg-surface-soft/60 text-content-muted">
            <tr>
              <th className="px-3 py-2 font-semibold">المحور</th>
              <th className="px-3 py-2 font-semibold">مطلوب</th>
              <th className="px-3 py-2 font-semibold">مؤلف</th>
              <th className="px-3 py-2 font-semibold">منشور</th>
              <th className="w-40 px-3 py-2 font-semibold">التغطية</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {subject.topics.map((t) => (
              <tr key={t.topic}>
                <td className="px-3 py-2 text-content">{t.topic}</td>
                <td className="nums px-3 py-2 text-content-muted">{t.required}</td>
                <td className="nums px-3 py-2 text-content-muted">{t.authored}</td>
                <td className="nums px-3 py-2 text-accent">{t.published}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <ProgressBar value={t.pct} className="flex-1" />
                    <span className="nums w-8 text-left text-content-subtle">{t.pct}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Metric({ label, value, icon: Icon, tone = 'text-content' }) {
  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-content-muted">{label}</span>
        {Icon && <Icon size={16} className={tone} />}
      </div>
      <div className={`nums mt-1 text-2xl font-bold ${tone}`}>{value}</div>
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
