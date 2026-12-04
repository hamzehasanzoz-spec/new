import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Plus, ChevronDown, FileText, AlertTriangle, CheckCircle2, Send, X,
} from 'lucide-react';
import Card from '../../components/ui/Card';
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
    if (!openUnit && coverage.units.length) setOpenUnit(coverage.units[0].id);
  }, [coverage.units, openUnit]);

  const subjectOptions = useMemo(() => {
    const out = [];
    coverage.units.forEach((u) => u.subjects.forEach((s) => out.push({
      id: s.id, label: `${s.ar} · ${u.year ? `السنة ${u.year}` : u.title}`,
    })));
    return out;
  }, [coverage.units]);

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
    addQuestion({
      ...form,
      options,
      answer: Math.min(form.answer, options.length - 1),
    });
    setForm(EMPTY_FORM);
    setShowForm(false);
    toast.success('حُفظ السؤال كمسودة — أرسله للمراجعة ثم انشره');
  };

  const pending = questions.filter((q) => q.status === 'draft' || q.status === 'review');

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-extrabold text-content flex items-center gap-2">
            <BarChart3 size={22} className="text-brand" /> لوحة التغطية
          </h2>
          <p className="text-xs text-content-muted">
            المطلوب {REQUIRED_PER_SUBJECT} سؤالاً لكل مادة · التغطية تُحدَّث تلقائياً عند النشر.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? <X size={15} /> : <Plus size={15} />} {showForm ? 'إغلاق' : 'إضافة سؤال'}
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {FACULTIES.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => { setFaculty(f.id); setOpenUnit(null); setOpenSubject(null); }}
            className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${
              faculty === f.id ? 'bg-brand text-white border-transparent' : 'bg-surface-card text-content-muted border-border hover:border-brand/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Metric label="المواد" value={coverage.totals.subjects} />
        <Metric label="منشور" value={coverage.totals.published} color="text-accent" />
        <Metric label="قيد المراجعة" value={coverage.totals.inReview} color="text-warn" />
        <Metric label="التغطية" value={`${coverage.totals.pct}%`} color="text-brand" />
      </div>

      {showForm && (
        <Card variant="default" className="p-4 space-y-3" hover={false}>
          <h3 className="font-bold text-content text-sm">سؤال جديد (مسودة)</h3>
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="المادة">
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
              >
                <option value="">اختر المادة…</option>
                {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </Field>
            <Field label="المحور / الموضوع">
              <input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="مثال: Stroke" className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content" />
            </Field>
            <Field label="النوع">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content">
                {Object.entries(QUESTION_TYPES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </Field>
            <Field label="الترخيص">
              <select value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content">
                {LICENSES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="نص السؤال">
                <textarea rows="2" value={form.stem} onChange={(e) => setForm({ ...form, stem: e.target.value })} className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content" />
              </Field>
            </div>
            {form.type === 'tf' ? (
              <Field label="الإجابة الصحيحة">
                <select value={form.answer} onChange={(e) => setForm({ ...form, answer: Number(e.target.value) })} className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content">
                  <option value={0}>صح</option>
                  <option value={1}>خطأ</option>
                </select>
              </Field>
            ) : (
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {form.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct"
                      checked={form.answer === i}
                      onChange={() => setForm({ ...form, answer: i })}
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
                      className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
                    />
                  </div>
                ))}
              </div>
            )}
            <Field label="الشرح">
              <input value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content" />
            </Field>
            <Field label="المصدر">
              <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="كتاب/مرجع + صفحة" className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content" />
            </Field>
            <div className="md:col-span-2 flex justify-end">
              <Button variant="primary" size="sm" type="submit"><Plus size={15} /> حفظ كمسودة</Button>
            </div>
          </form>
        </Card>
      )}

      {coverage.units.length === 0 ? (
        <Card variant="default" className="p-8 text-center text-content-muted" hover={false}>
          لا توجد مواد لهذه الكلية بعد.
        </Card>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {coverage.units.map((u) => (
              <button
                key={`${u.trackId}-${u.id}`}
                type="button"
                onClick={() => { setOpenUnit(u.id); setOpenSubject(null); }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  openUnit === u.id ? 'bg-brand/10 text-brand border-brand/30' : 'bg-surface-card text-content-muted border-border hover:border-brand/30'
                }`}
              >
                {u.year ? `السنة ${u.year}` : u.title}
                <span className="mr-1.5 text-[10px] opacity-70">{u.subjects.length}</span>
              </button>
            ))}
          </div>

          {coverage.units.filter((u) => u.id === openUnit).map((unit) => (
            <Card key={`${unit.trackId}-${unit.id}`} variant="default" className="p-0 overflow-hidden" hover={false}>
              <div className="p-4 border-b border-border flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-content">{unit.year ? `السنة ${unit.year}` : unit.title}</div>
                  <div className="text-[11px] text-content-subtle">{unit.trackLabel}</div>
                </div>
                <div className="text-[11px] text-content-muted nums">
                  {unit.subjects.reduce((a, s) => a + s.published, 0)} منشور / {unit.subjects.reduce((a, s) => a + s.required, 0)} مطلوب
                </div>
              </div>

              <div className="divide-y divide-border">
                {unit.subjects.map((s) => {
                  const isOpen = openSubject === s.id;
                  return (
                    <div key={s.id}>
                      <button
                        type="button"
                        onClick={() => setOpenSubject(isOpen ? null : s.id)}
                        className="w-full text-start p-4 flex items-center gap-3 hover:bg-surface-soft transition-colors"
                      >
                        <ChevronDown size={16} className={`text-content-subtle shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-content truncate">{s.ar}</span>
                            {s.pct < 100 && <span className="text-[10px] text-warn font-semibold inline-flex items-center gap-1"><AlertTriangle size={11} /> فجوة {s.gap}</span>}
                            {s.pct >= 100 && <span className="text-[10px] text-accent font-semibold inline-flex items-center gap-1"><CheckCircle2 size={11} /> مكتمل</span>}
                          </div>
                          <div className="flex items-center gap-2 mt-1.5">
                            <div className="flex-1 h-1.5 bg-surface-soft rounded-full overflow-hidden">
                              <div className="h-full bg-brand-gradient rounded-full" style={{ width: `${s.pct}%` }} />
                            </div>
                            <span className="text-[10px] text-content-subtle nums">{s.pct}%</span>
                          </div>
                        </div>
                        <div className="hidden sm:flex items-center gap-2 text-[10px] text-content-subtle nums shrink-0">
                          <Chip label="مؤلف" value={s.authored} />
                          <Chip label="مراجعة" value={s.inReview} />
                          <Chip label="منشور" value={s.published} />
                          <Chip label="مصدر" value={`${s.sourcePct}%`} />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-4 space-y-3 bg-surface-soft/40">
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {Object.entries(s.types).length === 0 ? (
                              <span className="text-[11px] text-content-subtle">لا أسئلة بعد</span>
                            ) : Object.entries(s.types).map(([type, count]) => (
                              <span key={type} className="text-[10px] bg-surface-card border border-border rounded-full px-2 py-1 text-content-muted">
                                {QUESTION_TYPES[type] || type}: <b className="nums">{count}</b>
                              </span>
                            ))}
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-right text-[11px]">
                              <thead className="text-content-subtle">
                                <tr>
                                  <th className="py-1.5 font-semibold">المحور</th>
                                  <th className="py-1.5 font-semibold">المطلوب</th>
                                  <th className="py-1.5 font-semibold">المؤلف</th>
                                  <th className="py-1.5 font-semibold">المنشور</th>
                                  <th className="py-1.5 font-semibold">التغطية</th>
                                </tr>
                              </thead>
                              <tbody>
                                {s.topics.map((t) => (
                                  <tr key={t.topic} className="border-t border-border/60">
                                    <td className="py-1.5 text-content">{t.topic}</td>
                                    <td className="py-1.5 nums text-content-muted">{t.required}</td>
                                    <td className="py-1.5 nums text-content-muted">{t.authored}</td>
                                    <td className="py-1.5 nums text-accent">{t.published}</td>
                                    <td className="py-1.5">
                                      <div className="flex items-center gap-2">
                                        <div className="w-16 h-1.5 bg-surface-soft rounded-full overflow-hidden">
                                          <div className="h-full bg-brand-gradient rounded-full" style={{ width: `${t.pct}%` }} />
                                        </div>
                                        <span className="nums text-content-subtle">{t.pct}%</span>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </>
      )}

      {pending.length > 0 && (
        <Card variant="default" className="p-4 space-y-2" hover={false}>
          <div className="font-bold text-content text-sm flex items-center gap-2">
            <FileText size={15} className="text-brand" /> مسودات بانتظار الإجراء
          </div>
          <div className="space-y-2">
            {pending.slice(0, 8).map((q) => (
              <div key={q.id} className="flex items-center justify-between gap-2 bg-surface-soft border border-border rounded-lg p-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-content truncate">{q.stem}</div>
                  <div className="text-[10px] text-content-subtle">
                    {STATUS_LABELS[q.status]} · {q.topic || 'عام'}
                  </div>
                </div>
                {q.status === 'draft' ? (
                  <Button variant="outline" size="sm" onClick={() => { setQuestionStatus(q.id, 'review'); toast.success('أُرسل للمراجعة'); }}>
                    <Send size={13} /> مراجعة
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={() => { setQuestionStatus(q.id, 'published'); toast.success('نُشر السؤال — تحدثت التغطية'); }}>
                    <CheckCircle2 size={13} /> نشر
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function Metric({ label, value, color = 'text-content' }) {
  return (
    <div className="bg-surface-card border border-border rounded-xl p-3 text-center">
      <div className={`text-2xl font-black nums ${color}`}>{value}</div>
      <div className="text-[10px] text-content-subtle">{label}</div>
    </div>
  );
}

function Chip({ label, value }) {
  return (
    <span className="inline-flex items-center gap-1 bg-surface-card border border-border rounded-md px-1.5 py-0.5">
      {label} <b className="text-content">{value}</b>
    </span>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold text-content-muted">{label}</span>
      {children}
    </label>
  );
}
