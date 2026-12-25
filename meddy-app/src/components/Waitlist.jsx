import React, { useState } from 'react';
import { Send, Check } from 'lucide-react';
import { m } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { friendlyAction } from '../lib/friendlyError';
import { track } from '../lib/analytics';
import { MIN_PASSWORD, validateNewPassword } from '../lib/passwords';
import Logo from './Logo';
import Button from './ui/Button';

const FACULTIES = [
  { slug: 'medicine', name: 'الطب البشري' },
  { slug: 'dentistry', name: 'طب الأسنان' },
  { slug: 'pharmacy', name: 'الصيدلة' },
];

export default function Waitlist({ onSuccess, onBack, onLoginClick }) {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', faculty_slug: '', year: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.faculty_slug || !form.year) return setError('الرجاء اختيار الكلية والسنة.');
    const issue = validateNewPassword(form.password, form.password);
    if (issue === 'short') return setError(`كلمة المرور يجب أن تكون ${MIN_PASSWORD} أحرف على الأقل.`);
    if (issue === 'weak') return setError('كلمة المرور سهلة التخمين؛ اختر عبارة غير متوقعة.');

    setLoading(true);
    setError('');

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.full_name.trim() } },
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          throw new Error('هذا البريد مسجل مسبقاً. الرجاء تسجيل الدخول من الزر أدناه.');
        }
        throw authError;
      }

      const { error: dbError } = await supabase.from('waitlist').insert([{
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        faculty_slug: form.faculty_slug,
        year: Number(form.year),
      }]);

      if (dbError && dbError.code !== '23505') {
        throw dbError;
      }

      localStorage.setItem('waitlist_email', form.email);
      track('waitlist_join', { year: form.year, faculty: form.faculty_slug });
      onSuccess(form.full_name);
    } catch (err) {
      setError(friendlyAction('إرسال طلب الحجز', err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface" dir="rtl">
      <div className="mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-2">
        {/* اللوحة التعريفية */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-gradient-deep p-10 text-white lg:flex">
          <div className="flex items-center gap-3">
            <Logo size={44} showText={false} />
            <span className="text-lg font-bold tracking-tight">MEDDY BUDDY</span>
          </div>

          <div className="relative z-10 max-w-sm">
            <h2 className="text-3xl font-bold leading-snug">
              احجز مقعدك
              <br />
              في النسخة التجريبية.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white">
              أول 1000 طالب فقط. أكمل بياناتك للانضمام إلينا والبدء بمسارك الدراسي.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-white">
              {[
                'محتوى مخصص لكل كلية وسنة',
                'جلسات وتحديات قصيرة',
                'متابعة تقدمك أسبوعاً بأسبوع',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold"><Check size={12} strokeWidth={3} /></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/60">منصة الدراسة الذكية لطلاب الجامعات السورية</p>
        </div>

        {/* النموذج */}
        <div className="flex items-center justify-center p-6 sm:p-10">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md"
          >
            <div className="mb-8 flex flex-col items-center text-center lg:hidden">
              <Logo size={56} showText={false} />
              <h1 className="mt-4 text-xl font-bold text-content">MEDDY BUDDY</h1>
            </div>

            <div className="mb-6 hidden lg:block">
              <h1 className="text-2xl font-bold tracking-tight text-content">احجز مقعدك</h1>
              <p className="mt-1 text-sm text-content-muted">أكمل بياناتك للانضمام إلى النسخة التجريبية.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="waitlist-name" className="mb-1 block text-xs font-semibold text-content-muted">الاسم الكامل</label>
                <input
                  id="waitlist-name"
                  required
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="form-control"
                  placeholder="الاسم الثلاثي"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="waitlist-faculty" className="mb-1 block text-xs font-semibold text-content-muted">الكلية</label>
                  <select
                    id="waitlist-faculty"
                    value={form.faculty_slug}
                    onChange={(e) => setForm({ ...form, faculty_slug: e.target.value })}
                    className="form-control"
                  >
                    <option value="">اختر الكلية</option>
                    {FACULTIES.map((f) => (
                      <option key={f.slug} value={f.slug}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="waitlist-year" className="mb-1 block text-xs font-semibold text-content-muted">السنة الدراسية</label>
                  <select
                    id="waitlist-year"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className="form-control"
                  >
                    <option value="">اختر السنة</option>
                    {[1, 2, 3, 4, 5, 6].map((y) => (
                      <option key={y} value={y}>السنة {y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="waitlist-email" className="mb-1 block text-xs font-semibold text-content-muted">البريد الإلكتروني</label>
                <input
                  id="waitlist-email"
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="form-control"
                  placeholder="you@example.com"
                  dir="ltr"
                />
              </div>

              <div>
                <label htmlFor="waitlist-password" className="mb-1 block text-xs font-semibold text-content-muted">كلمة المرور</label>
                <input
                  id="waitlist-password"
                  required
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="form-control"
                  minLength={MIN_PASSWORD}
                  placeholder={`${MIN_PASSWORD} أحرف على الأقل`}
                />
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                <Send size={16} />
                احجز مقعدك
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-5 text-center">
              <p className="text-sm text-content-muted">
                لديك حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="font-semibold text-brand hover:underline"
                >
                  تسجيل الدخول الآن
                </button>
              </p>
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="mt-3 text-xs font-semibold text-content-subtle hover:text-brand hover:underline"
                >
                  رجوع
                </button>
              )}
            </div>
          </m.div>
        </div>
      </div>
    </div>
  );
}
