import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import Logo from './Logo';
import { motion } from 'framer-motion';
import CoachMascotPro from './CoachMascotPro';
import { 
  ChevronRight, Mail, Lock 
} from 'lucide-react';

const FACULTIES = [
  { slug: 'medicine', name: 'الطب البشري', icon: '🩺' },
  { slug: 'dentistry', name: 'طب الأسنان', icon: '🦷' },
  { slug: 'pharmacy', name: 'الصيدلة', icon: '💊' },
];

export default function Waitlist({ onSuccess, onBack, onLoginClick }) {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', faculty_slug: '', year: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.faculty_slug || !form.year) return setError('الرجاء اختيار الكلية والسنة.');
    if (form.password.length < 6) return setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
    
    setLoading(true);
    setError('');
    
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          throw new Error('هذا البريد مسجل مسبقاً. الرجاء تسجيل الدخول من الزر أدناه.');
        }
        throw authError;
      }

      const { error: dbError } = await supabase.from('waitlist').insert([{
        full_name: form.full_name,
        email: form.email,
        faculty_slug: form.faculty_slug,
        year: form.year
      }]);

      if (dbError && dbError.code !== '23505') {
        throw dbError;
      }
      
      localStorage.setItem('waitlist_email', form.email);
      onSuccess(form.full_name);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-4" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="w-full max-w-lg bg-surface-card border border-border rounded-2xl p-8"
      >
        <div className="flex justify-center mb-6"><Logo size={48} showText={false} /></div>
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-content mb-2">احجز مقعدك في النسخة التجريبية</h1>
          <p className="text-sm text-content-muted">أول 1000 طالب فقط. أكمل بياناتك للانضمام إلينا!</p>
        </div>

        <div className="flex justify-center mb-4">
          <CoachMascotPro state="idle" size={56} floating={true} breathing={true} interactive={true} aura={true} />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-content-muted mb-1">الاسم الكامل</label>
            <input required type="text" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})}
              className="w-full bg-surface-soft border border-border rounded-md px-3 py-2.5 text-sm text-content focus:border-primary focus:outline-none" placeholder="الاسم الثلاثي" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-content-muted mb-1">الكلية</label>
              <select value={form.faculty_slug} onChange={e => setForm({...form, faculty_slug: e.target.value})}
                className="w-full bg-surface-soft border border-border rounded-md px-3 py-2.5 text-sm text-content focus:border-primary focus:outline-none">
                <option value="">اختر الكلية</option>
                {FACULTIES.map(f => (
                  <option key={f.slug} value={f.slug}>{f.icon} {f.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-content-muted mb-1">السنة الدراسية</label>
              <select value={form.year} onChange={e => setForm({...form, year: e.target.value})}
                className="w-full bg-surface-soft border border-border rounded-md px-3 py-2.5 text-sm text-content focus:border-primary focus:outline-none">
                <option value="">اختر السنة</option>
                {[1,2,3,4,5,6].map(y => (
                  <option key={y} value={y}>السنة {y}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-content-muted mb-1">البريد الإلكتروني</label>
            <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="w-full bg-surface-soft border border-border rounded-md px-3 py-2.5 text-sm text-content focus:border-primary focus:outline-none" placeholder="you@example.com" />
          </div>

          <div>
            <label className="block text-xs font-bold text-content-muted mb-1">كلمة المرور</label>
            <input required type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
              className="w-full bg-surface-soft border border-border rounded-md px-3 py-2.5 text-sm text-content focus:border-primary focus:outline-none" placeholder="كلمة مرور قوية (6 أحرف على الأقل)" />
          </div>

          {error && (
            <div className="p-3 rounded-md bg-red-50/10 border border-red-50/20 text-red-500 text-sm">
              {error}
            </div>
          )}

          <Button variant="primary" type="submit" fullWidth loading={loading} className="px-6">
            {loading ? <span className="flex items-center gap-2"><Send size={18} /> جاري التسجيل...</span> : <span className="flex items-center gap-2">احجز مقعدك</span>}
          </Button>
        </form>

        <div className="text-center mt-6 pt-6 border-t border-border">
          <p className="text-sm text-content-muted">
            لديك حساب بالفعل؟{' '}
            <button onClick={onLoginClick} className="text-brand font-semibold hover:text-brand-hover underline">
              تسجيل الدخول الآن
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Button({ children, variant = 'primary', type = 'button', loading = false, className = '', disabled = false, onClick }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading}
      className={`w-full py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2
        ${variant === 'primary' ? 'bg-brand text-white hover:bg-brand-hover' : 'bg-surface-soft text-content hover:bg-surface'}`}>
      {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /></span> <span>جاري المعالجة...</span></span> : children}
    </button>
  );
}