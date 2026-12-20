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
import { addQuestion, getQuestions, CONTENT_EVENT } from './contentStore';
import { toast } from '../../lib/toast';
import CoverageForm, { EMPTY_FORM } from './CoverageForm';
import SubjectDetails from './CoverageSubjectDetails';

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
        <CoverageForm
          form={form}
          setForm={setForm}
          subjectOptions={subjectOptions}
          submit={submit}
        />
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
