import React, { useState } from 'react';
import {
  User, Clock, BarChart3, BookOpen, Globe, Bot, Check, ChevronLeft,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { friendlyAction } from '../lib/friendlyError';
import { Page, PageHeader, Panel, ProgressBar } from './ui/Page';
import Button from './ui/Button';

const SECTIONS = [
  { id: 'basic', title: 'معلوماتك الأساسية', icon: User },
  { id: 'time', title: 'وقتك وأهدافك', icon: Clock },
  { id: 'level', title: 'مستواك وموادك', icon: BarChart3 },
  { id: 'study', title: 'أسلوب دراستك', icon: BookOpen },
  { id: 'env', title: 'بيئتك وعوائقك', icon: Globe },
  { id: 'ai', title: 'تفضيلاتك مع AI', icon: Bot },
];

const LEVELS = ['ضعيف', 'متوسط', 'جيد', 'ممتاز'];

// ─────────────────────────────────────────────
// مكوّنات مساعدة
// ─────────────────────────────────────────────

function Field({ label, hint, required, children }) {
  // الحقل لا يحمل id مشتركاً مع <label>، فنمرّر اسمه إلى عنصر التحكم نفسه:
  // TextInput يستلم aria-label، ومجموعات الاختيار تستلم اسم مجموعتها.
  const control = React.isValidElement(children)
    ? React.cloneElement(children, { 'aria-label': label })
    : children;
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-content-muted">
        {label}
        {required && <span className="text-danger">*</span>}
      </label>
      {hint && <p className="mb-1.5 text-[11px] text-content-subtle">{hint}</p>}
      {control}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, ...rest }) {
  return (
    <input
      type="text"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="form-control"
      {...rest}
    />
  );
}

function RadioGroup({ options, value, onChange, ...rest }) {
  return (
    <div role="radiogroup" {...rest} className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <label
            key={opt}
            className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              active
                ? 'border-brand/30 bg-brand/10 text-brand'
                : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
            }`}
          >
            <input
              type="radio"
              className="sr-only"
              checked={active}
              onChange={() => onChange(opt)}
            />
            {opt}
          </label>
        );
      })}
    </div>
  );
}

function CheckGroup({ options, values = [], onChange, ...rest }) {
  const toggle = (opt) => {
    onChange(values.includes(opt) ? values.filter((v) => v !== opt) : [...values, opt]);
  };
  return (
    <div role="group" {...rest} className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = values.includes(opt);
        return (
          <label
            key={opt}
            className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              active
                ? 'border-brand/30 bg-brand/10 text-brand'
                : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
            }`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={active}
              onChange={() => toggle(opt)}
            />
            {opt}
          </label>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────
// المكوّن الأساسي
// ─────────────────────────────────────────────

export default function Questionnaire({ session, onComplete }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const currentSection = SECTIONS[step];
  const totalSteps = SECTIONS.length;
  const progress = ((step + 1) / totalSteps) * 100;
  const CurrentIcon = currentSection.icon;

  const setField = (key, value) => setAnswers((prev) => ({ ...prev, [key]: value }));

  const handleSubmitSection = (e) => {
    if (e) e.preventDefault();
    setError(null);
    if (submitting) return;
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      if (step < SECTIONS.length - 1) {
        setStep(step + 1);
      } else {
        submitFinal();
      }
    }, 300);
  };

  const submitFinal = async () => {
    try {
      setSubmitting(true);
      const { error } = await supabase
        .from('profiles')
        .update({ ...answers, questionnaire_completed: true })
        .eq('id', session.user.id);
      if (error) throw error;
      if (onComplete) onComplete();
    } catch (err) {
      setError(friendlyAction('حفظ بيانات التعريف', err));
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  return (
    <Page>
      <PageHeader
        eyebrow="البداية"
        title="استبيان أولي"
        description="ساعدنا في معرفة المزيد عنك لتخصيص تجربتك مع MEDDY BUDDY."
        actions={
          <span className="rounded-full border border-border bg-surface-card px-3 py-1 text-xs font-semibold text-content-muted">
            الخطوة <span className="nums text-content">{step + 1}</span> من <span className="nums text-content">{totalSteps}</span>
          </span>
        }
      />

      <ProgressBar value={progress} />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* قائمة الخطوات */}
        <aside className="hidden lg:block">
          <Panel className="p-2">
            <ol className="space-y-0.5">
              {SECTIONS.map((section, idx) => {
                const Icon = section.icon;
                const done = idx < step;
                const active = idx === step;
                return (
                  <li key={section.id}>
                    <div
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                        active
                          ? 'bg-brand/10 text-brand'
                          : done
                            ? 'text-content'
                            : 'text-content-subtle'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                          active
                            ? 'bg-brand text-white'
                            : done
                              ? 'bg-accent/15 text-accent'
                              : 'bg-surface-soft text-content-subtle'
                        }`}
                      >
                        {done ? <Check size={13} /> : <Icon size={13} />}
                      </span>
                      <span className="truncate">{section.title}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </aside>

        {/* محتوى الخطوة */}
        <div className="min-w-0 space-y-4">
          <Panel className="p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-border pb-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <CurrentIcon size={17} />
              </span>
              <h2 className="text-base font-bold text-content">{currentSection.title}</h2>
            </div>

            <form onSubmit={handleSubmitSection} className="space-y-5">
              {step === 0 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="الاسم الكامل" required>
                    <TextInput value={answers.full_name} onChange={(v) => setField('full_name', v)} placeholder="أدخل اسمك الكامل" />
                  </Field>
                  <Field label="الجامعة" required>
                    <TextInput value={answers.university} onChange={(v) => setField('university', v)} placeholder="اسم الجامعة" />
                  </Field>
                  <Field label="المرحلة الدراسية" required>
                    <RadioGroup
                      options={['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة', 'السنة السادسة']}
                      value={answers.current_stage || ''}
                      onChange={(v) => setField('current_stage', v)}
                    />
                  </Field>
                  <Field label="التخصص" required>
                    <TextInput value={answers.faculty_name} onChange={(v) => setField('faculty_name', v)} placeholder="مثال: كلية الطب" />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="عدد ساعات الدراسة اليومية" required>
                    <TextInput value={answers.daily_hours} onChange={(v) => setField('daily_hours', v)} placeholder="مثال: 4 ساعات" />
                  </Field>
                  <Field label="الهدف الدراسي" required>
                    <TextInput value={answers.score_goal} onChange={(v) => setField('score_goal', v)} placeholder="مثال: 90%" />
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="مستواك في المواد الدراسية" required>
                    <RadioGroup options={LEVELS} value={answers.subject_level || ''} onChange={(v) => setField('subject_level', v)} />
                  </Field>
                  <Field label="المواد المفضلة" required>
                    <TextInput value={answers.favorite_subjects} onChange={(v) => setField('favorite_subjects', v)} placeholder="مثال: التشريح، الفسيولوجيا" />
                  </Field>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="وقت الدراسة المفضل" required>
                    <RadioGroup options={['صباحاً', 'مساءً', 'ليلاً', 'أي وقت']} value={answers.study_time || ''} onChange={(v) => setField('study_time', v)} />
                  </Field>
                  <Field label="طريقة المذاكرة المفضلة" required>
                    <CheckGroup
                      options={['مذاكرة فردية', 'مذاكرة جماعية', 'مشاهدة فيديوهات', 'حل أسئلة', 'قراءة الكتب']}
                      values={answers.study_methods || []}
                      onChange={(v) => setField('study_methods', v)}
                    />
                  </Field>
                </div>
              )}

              {step === 4 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="بيئة الدراسة" required>
                    <RadioGroup options={['منزل هادئ', 'مكتبة', 'كافيه', 'أي مكان']} value={answers.study_env || ''} onChange={(v) => setField('study_env', v)} />
                  </Field>
                  <Field label="العوائق الدراسية" required>
                    <CheckGroup
                      options={['انشغال بالمذاكرة الأخرى', 'نقص التركيز', 'صعوبة الفهم', 'ضغط الوقت', 'أخرى']}
                      values={answers.obstacles || []}
                      onChange={(v) => setField('obstacles', v)}
                    />
                  </Field>
                </div>
              )}

              {step === 5 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="تفضيل أسلوب الشرح" required>
                    <RadioGroup options={['بسيط وسهل', 'تفصيلي وعميق', 'بأمثلة عملية', 'بأمثلة نظرية']} value={answers.explanation_style || ''} onChange={(v) => setField('explanation_style', v)} />
                  </Field>
                  <Field label="سرعة الرد المفضلة" required>
                    <RadioGroup options={['سريع', 'متوسط', 'ببطء']} value={answers.response_speed || ''} onChange={(v) => setField('response_speed', v)} />
                  </Field>
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                {step > 0 ? (
                  <Button type="button" variant="outline" size="sm" onClick={handleBack}>
                    السابق
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit" variant="primary" size="sm" loading={submitting}>
                  {step === SECTIONS.length - 1 ? 'إنهاء الاستبيان' : 'التالي'}
                  {step < SECTIONS.length - 1 && <ChevronLeft size={16} />}
                </Button>
              </div>
            </form>
          </Panel>
        </div>
      </div>
    </Page>
  );
}
