import React, { useState, useEffect } from 'react';
import {
  BarChart2, Plus, Trash2, TrendingUp, TrendingDown, Minus,
  Trophy, AlertTriangle, Save, X, CheckCircle2,
  Laugh, Smile, Meh, Frown, Check,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge,
} from './ui/Page';
import Button from './ui/Button';
import EmptyState from './ui/EmptyState';
import {
  saveWeeklyReport,
  listWeeklyReports,
  deleteWeeklyReport,
  hasCurrentWeekReport,
  getCurrentWeekStart,
  computeAccuracy,
  formatWeek,
} from '../lib/weeklyCheckin';
import { toast, confirmDialog } from '../lib/toast';

const MOODS = [
  { value: 'ممتاز', Icon: Laugh, color: 'text-accent' },
  { value: 'جيد', Icon: Smile, color: 'text-brand' },
  { value: 'متوسط', Icon: Meh, color: 'text-warn' },
  { value: 'سيء', Icon: Frown, color: 'text-danger' },
];

const EMPTY_FORM = {
  hours_studied: '',
  questions_attempted: '',
  questions_correct: '',
  subjects_studied: [],
  mood: 'جيد',
  challenges: '',
  achievements: '',
};

export default function WeeklyCheckin({ session, profile }) {
  const [stage, setStage] = useState('list');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reports, setReports] = useState([]);
  const [currentWeekDone, setCurrentWeekDone] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const userId = session?.user?.id;

  useEffect(() => { loadData(); }, [userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [list, hasCurrent] = await Promise.all([
        listWeeklyReports(userId, 12),
        hasCurrentWeekReport(userId),
      ]);
      setReports(list);
      setCurrentWeekDone(hasCurrent);
    } catch (err) {
      console.error('فشل التحميل:', err);
    } finally {
      setLoading(false);
    }
  };

  const upd = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const toggleSubject = (s) => {
    setForm((prev) => ({
      ...prev,
      subjects_studied: prev.subjects_studied.includes(s)
        ? prev.subjects_studied.filter((x) => x !== s)
        : [...prev.subjects_studied, s],
    }));
  };

  const handleSubmit = async () => {
    if (!form.hours_studied && !form.questions_attempted) {
      return toast.warning('الرجاء إدخال ساعات الدراسة أو عدد الأسئلة');
    }
    setSaving(true);
    try {
      await saveWeeklyReport(userId, {
        hours_studied: parseFloat(form.hours_studied) || 0,
        questions_attempted: parseInt(form.questions_attempted) || 0,
        questions_correct: parseInt(form.questions_correct) || 0,
        subjects_studied: form.subjects_studied,
        mood: form.mood,
        challenges: form.challenges.trim() || null,
        achievements: form.achievements.trim() || null,
      });
      setStage('list');
      setForm(EMPTY_FORM);
      loadData();
      toast.success('تم حفظ التقرير');
    } catch (err) {
      toast.error('فشل الحفظ: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog('حذف هذا التقرير؟'))) return;
    try {
      await deleteWeeklyReport(id);
      loadData();
      toast.success('تم الحذف');
    } catch (err) {
      toast.error('فشل الحذف: ' + err.message);
    }
  };

  const getTrend = (index) => {
    if (index >= reports.length - 1) return null;
    const diff = computeAccuracy(reports[index]) - computeAccuracy(reports[index + 1]);
    if (Math.abs(diff) < 5) return { Icon: Minus, color: 'text-content-muted', text: 'ثابت' };
    if (diff > 0) return { Icon: TrendingUp, color: 'text-accent', text: `+${diff}%` };
    return { Icon: TrendingDown, color: 'text-danger', text: `${diff}%` };
  };

  if (stage === 'form') {
    const subjectOptions = profile?.target_subjects || [];
    return (
      <Page width="narrow">
        <PageHeader
          icon={BarChart2}
          title={`تقرير أسبوع ${formatWeek(getCurrentWeekStart())}`}
          description="خصص دقيقتين لتقييم تقدمك قبل بدء الأسبوع القادم."
          actions={(
            <Button variant="outline" size="sm" onClick={() => setStage('list')}>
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
            <Button variant="outline" size="sm" onClick={() => setStage('list')} className="flex-1">
              إلغاء
            </Button>
            <Button variant="primary" size="sm" onClick={handleSubmit} disabled={saving} loading={saving} className="flex-[2]">
              <Save size={15} /> حفظ التقرير
            </Button>
          </div>
        </Panel>
      </Page>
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
        <div className="flex items-center gap-2 rounded-lg border border-accent/25 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent">
          <CheckCircle2 size={16} /> أحسنت! سجّلت تقرير هذا الأسبوع.
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-lg border border-warn/30 bg-warn/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-bold text-warn">لم تُسجّل تقرير هذا الأسبوع</div>
            <div className="mt-0.5 text-xs text-warn/80">خصص دقيقتين لتقييم تقدمك.</div>
          </div>
          <Button variant="primary" size="sm" onClick={() => setStage('form')}>
            <Plus size={14} /> إضافة تقرير الآن
          </Button>
        </div>
      )}

      <section className="space-y-3">
        <SectionHeader
          icon={BarChart2}
          title={`سجل الأسابيع (${reports.length})`}
          description="آخر 12 أسبوعاً."
        />

        {loading ? (
          <Panel className="p-12 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-border border-t-brand" />
          </Panel>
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
            {reports.map((r, idx) => {
              const accuracy = computeAccuracy(r);
              const trend = getTrend(idx);
              const moodData = MOODS.find((m) => m.value === r.mood) || MOODS[1];
              return (
                <Panel key={r.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-content">
                        أسبوع {formatWeek(r.week_start)}
                      </div>
                      <div className={`mt-0.5 flex items-center gap-1 text-xs ${moodData.color}`}>
                        <moodData.Icon size={14} /> {r.mood}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {trend && (
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${trend.color}`}>
                          <trend.Icon size={13} /> {trend.text}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        aria-label="حذف التقرير"
                        className="rounded-md p-1.5 text-content-subtle transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2">
                    <MiniStat label="ساعات" value={r.hours_studied} tone="text-brand" />
                    <MiniStat label="أسئلة" value={r.questions_attempted} tone="text-warn" />
                    <MiniStat label="صحيحة" value={r.questions_correct} tone="text-accent" />
                    <MiniStat
                      label="الدقة"
                      value={`${accuracy}%`}
                      tone={accuracy >= 70 ? 'text-accent' : accuracy >= 50 ? 'text-warn' : 'text-danger'}
                    />
                  </div>

                  {r.subjects_studied?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {r.subjects_studied.map((s) => (
                        <Badge key={s} tone="brand">{s}</Badge>
                      ))}
                    </div>
                  )}

                  {(r.achievements || r.challenges) && (
                    <div className="mt-3 space-y-2">
                      {r.achievements && (
                        <div className="flex items-start gap-2 rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-accent">
                          <Trophy size={13} className="mt-0.5 shrink-0" /> <span>{r.achievements}</span>
                        </div>
                      )}
                      {r.challenges && (
                        <div className="flex items-start gap-2 rounded-lg border border-warn/20 bg-warn/10 px-3 py-2 text-xs text-warn">
                          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> <span>{r.challenges}</span>
                        </div>
                      )}
                    </div>
                  )}
                </Panel>
              );
            })}
          </div>
        )}
      </section>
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

function MiniStat({ label, value, tone }) {
  return (
    <div className="rounded-lg bg-surface-soft p-2.5 text-center">
      <div className={`nums text-lg font-bold ${tone}`}>{value}</div>
      <div className="mt-0.5 text-[11px] text-content-subtle">{label}</div>
    </div>
  );
}
