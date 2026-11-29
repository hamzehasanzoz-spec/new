import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import CoachMascotPro, { MASCOT_STATES } from './CoachMascotPro';

const SECTIONS = [
  { id: 'basic',  title: 'معلوماتك الأساسية',  icon: '👤' },
  { id: 'time',   title: 'وقتك وأهدافك',       icon: '⏰' },
  { id: 'level',  title: 'مستواك وموادك',      icon: '📊' },
  { id: 'study',  title: 'أسلوب دراستك',       icon: '📚' },
  { id: 'env',    title: 'بيئتك وعوائقك',      icon: '🌍' },
  { id: 'ai',     title: 'تفضيلاتك مع AI',     icon: '🤖' },
];

const LEVELS = ['ضعيف', 'متوسط', 'جيد', 'ممتاز'];

// ─────────────────────────────────────────────
// مكوّنات مساعدة
// ─────────────────────────────────────────────

function Field({ label, hint, required, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label className="text-xs font-semibold text-content-muted leading-none">
        {label}
      </label>
      {required && <span className="text-xs text-danger">*</span>}
      {hint && <p className="text-xs text-content-subtle">{hint}</p>}
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder }) {
  return (
    <input
      type="text"
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ width:'100%', padding:11, borderRadius:8, border:'1px solid var(--border)', background:'var(--bg-soft)', color:'var(--text)', fontSize:'0.95em' }}
    />
  );
}

function TextArea({ value, onChange, placeholder, rows = 3 }) {
  return (
    <textarea
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      style={{ width:'100%', padding:11, borderRadius:8, border:'1px solid var(--bg-soft)', background:'var(--bg-soft)', color:'var(--text)', fontSize:'0.95em', resize:'vertical', fontFamily:'inherit' }}
    />
  );
}

function RadioGroup({ options, value, onChange, columns = 2 }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <label key={opt} className={`flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm transition-all duration-200 cursor-pointer ${value === opt ? 'bg-brand/10 border-brand-200 text-brand' : 'hover:bg-surface-soft'}`}>
          <input type="radio" checked={value === opt} onChange={() => onChange(opt)} />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  );
}

function CheckGroup({ options, values = [], onChange, columns = 2 }) {
  const toggle = (opt) => {
    onChange(values.includes(opt) ? values.filter(v => v !== opt) : [...values, opt]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <label key={opt} className={`flex items-center gap-2 px-4 py-2 rounded-xl border border-border ${values.includes(opt) ? 'bg-brand/10 border-brand-200 text-brand' : 'hover:bg-surface-soft'}`}>
          <input type="checkbox" checked={values.includes(opt)} onChange={() => toggle(opt)} />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// componente الأساسي
// ─────────────────────────────────────────────

export default function Questionnaire({ profile, session, onComplete }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const currentSection = SECTIONS[step];

  const totalSteps = SECTIONS.length;
  const progress = ((step) / totalSteps) * 100;

  const handleSubmitSection = (e) => {
    e.preventDefault();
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
      const { error } = await supabase.from('profiles').update(answers).eq('id', session.user.id);
      if (error) throw error;
      if (onComplete) onComplete();
    } catch (err) {
      setError(err.message || 'فشل حفظ البيانات');
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  return (
    <div className="max-w-4xl mx-auto pb-12 space-y-6" dir="rtl">
      {/* Header with Mascot */}
      <div className="flex items-center justify-between gap-6 mb-8">
        <div className="flex-shrink-0">
          <div className="w-14 h-14 rounded-3xl bg-brand/10 border border-brand/20 flex items-center justify-center">
            <CoachMascotPro state="idle" size={48} floating={true} breathing={true} interactive={true} aura={true} />
          </div>
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-content mb-1">استبيان أولي</h1>
          <p className="text-sm text-content-muted">ساعدنا في معرفة المزيد عنك لتخصيص تجربتك مع MEDDY BUDDY</p>
        </div>
        <div className="flex-shrink-0">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${step < SECTIONS.length - 1 ? 'bg-brand/10 text-brand border border-brand/20' : 'bg-green/10 text-green border border-green/200 text-green'}`}>
            الخطوة {step + 1} من {SECTIONS.length}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1 bg-surface-soft rounded-full overflow-hidden mb-6">
        <div className="h-full bg-gradient-to-r from-brand to-accent rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      {/* Section Content */}
      <div className="space-y-6">
        <div className="p-4 bg-surface-soft rounded-xl border border-border">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">{currentSection.icon}</span>
            <h2 className="text-lg font-bold text-content">{currentSection.title}</h2>
          </div>
          <div className="space-y-4">
            {/* Content will be rendered based on step */}
            {step === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="الاسم الكامل" required>
                  <TextInput value={answers.full_name || ''} onChange={v => setAnswers({...answers, full_name: v})} placeholder="أدخل اسمك الكامل" />
                </Field>
                <Field label="الجامعة" required>
                  <TextInput value={answers.university || ''} onChange={v => setAnswers({...answers, university: v})} placeholder="اسم الجامعة" />
                </Field>
                <Field label="المرحلة الدراسية" required>
                  <RadioGroup options={['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة', 'السنة السادسة']} value={answers.current_stage || ''} onChange={v => setAnswers({...answers, current_stage: v})} columns={2} />
                </Field>
                <Field label="التخصص" required>
                  <TextInput value={answers.faculty_name || ''} onChange={v => setAnswers({...answers, faculty_name: v})} placeholder="مثال: كلية الطب" />
                </Field>
              </div>
            )}
            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="عدد ساعات الدراسة اليومية" required>
                  <TextInput value={answers.daily_hours || ''} onChange={v => setAnswers({...answers, daily_hours: v})} placeholder="مثال: 4 ساعات" />
                </Field>
                <Field label="الهدف الدراسي" required>
                  <TextInput value={answers.score_goal || ''} onChange={v => setAnswers({...answers, score_goal: v})} placeholder="مثال: 90%" />
                </Field>
              </div>
            )}
            {step === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="مستواك في المواد الدراسية" required>
                  <RadioGroup options={LEVELS} value={answers.subject_level || ''} onChange={v => setAnswers({...answers, subject_level: v})} />
                </Field>
                <Field label="المواد المفضلة" required>
                  <TextInput value={answers.favorite_subjects || ''} onChange={v => setAnswers({...answers, favorite_subjects: v})} placeholder="مثال: التشريح، الفسيولوجيا" />
                </Field>
              </div>
            )}
            {step === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="وقت الدراسة المفضل" required>
                  <RadioGroup options={['صباحاً', 'مساءً', 'ليلاً', 'أي وقت']} value={answers.study_time || ''} onChange={v => setAnswers({...answers, study_time: v})} />
                </Field>
                <Field label="طريقة المذاكرة المفضلة" required>
                  <CheckGroup options={['مذاكرة فردية', 'مذاكرة جماعية', 'مشاهدة فيديوهات', 'حل أسئلة', 'قراءة الكتب']} values={answers.study_methods || []} onChange={v => setAnswers({...answers, study_methods: v})} />
                </Field>
              </div>
            )}
            {step === 4 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="بيئة الدراسة" required>
                  <RadioGroup options={['منزل هادئ', 'مكتبة', 'كافيه', 'أي مكان']} value={answers.study_env || ''} onChange={v => setAnswers({...answers, study_env: v})} />
                </Field>
                <Field label="العوائق الدراسية" required>
                  <CheckGroup options={['انشغال بالمذاكرة الأخرى', 'نقص التركيز', 'صعوبة الفهم', 'ضغط времени', 'أخرى']} values={answers.obstacles || []} onChange={v => setAnswers({...answers, obstacles: v})} />
                </Field>
              </div>
            )}
            {step === 5 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="تفضيل أسلوب الشرح" required>
                  <RadioGroup options={['بسيط وسهل', 'تفصيلي وعميق', 'بأمثلة عملية', 'بأمثلة نظرية']} value={answers.explanation_style || ''} onChange={v => setAnswers({...answers, explanation_style: v})} />
                </Field>
                <Field label="سرعة الرد المفضلة" required>
                  <RadioGroup options={['سريع', 'متوسط', 'ببطء']} value={answers.response_speed || ''} onChange={v => setAnswers({...answers, response_speed: v})} />
                </Field>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center mt-8">
        {step > 0 && (
          <Button variant="outline" onClick={handleBack} className="px-6">
            السابق
          </Button>
        )}
        <div className="flex-1 max-w-md">
          <div className="flex justify-end">
            <Button variant="primary" onClick={handleSubmitSection} loading={submitting} className="px-8">
              {step === SECTIONS.length - 1 ? 'إنهاء الاستبيان' : 'التالي'}
              {step < SECTIONS.length - 1 && <ChevronRight size={18} />}
            </Button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-4 rounded-xl bg-danger/10 border border-danger/20 text-danger text-sm">
          {error}
        </div>
      )}
    </div>
  );
}

// إضافة أيقونة تشيفرون右
function ChevronRight({ size = 18 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  );
}