import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Avatar from './Avatar';
import { uploadAvatar, deleteAvatar } from '../lib/avatar';
import { Plus, Trash2, Save, User, BookOpen, GraduationCap, Mail, ShieldCheck, Building2 } from 'lucide-react';
import Card from './ui/Card';
import Button from './ui/Button';
import Input from './ui/Input';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import Skeleton from './ui/Skeleton';
import GameStats from '../games/components/GameStats';
import GameHistory from '../games/components/GameHistory';
import { toast, confirmDialog } from '../lib/toast';

export default function Profile({ profile, session, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [grades, setGrades] = useState([]);
  const [newGrade, setNewGrade] = useState({ subject_name: '', year: profile?.year || '', theory_grade: '', practical_grade: '' });
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    university: profile?.university || '',
    current_stage: profile?.current_stage || '',
    score_goal: profile?.score_goal || '',
  });

  const facultyColors = {
    medicine: { primary: '#3B82F6', bg: 'bg-blue-50/50', text: 'text-blue-600', dark: 'text-blue-700' },
    dentistry: { primary: '#10B981', bg: 'bg-emerald-50/50', text: 'text-emerald-600', dark: 'text-emerald-700' },
    pharmacy: { primary: '#8B5CF6', bg: 'bg-purple-50/50', text: 'text-purple-600', dark: 'text-purple-700' },
    step: { primary: '#F59E0B', bg: 'bg-amber-50/50', text: 'text-amber-600', dark: 'text-amber-700' },
  };
  const facultyColor = facultyColors[profile?.faculty_slug || 'medicine'] || facultyColors.medicine;

  useEffect(() => {
    fetchGrades();
  }, [session?.user?.id]);

  const fetchGrades = async () => {
    try {
      const { data } = await supabase.from('student_grades').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false });
      if (data) setGrades(data);
    } catch (err) {
      setError('فشل تحميل علاماتك الدراسية');
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      await supabase.from('profiles').update(form).eq('id', session.user.id);
      setEditing(false);
      if (onUpdate) onUpdate();
    } catch (err) {
      setError(err.message || 'فشل حفظ التعديلات');
    } finally {
      setLoading(false);
    }
  };

  const handleAddGrade = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const { error } = await supabase.from('student_grades').insert([{
        user_id: session.user.id,
        subject_name: newGrade.subject_name,
        year: parseInt(newGrade.year),
        theory_grade: parseFloat(newGrade.theory_grade) || 0,
        practical_grade: parseFloat(newGrade.practical_grade) || 0,
      }]);
      if (error) throw error;
      setNewGrade({ subject_name: '', year: profile?.year || '', theory_grade: '', practical_grade: '' });
      fetchGrades();
    } catch (err) {
      setError(err.message || 'فشل إضافة المادة');
    }
  };

  const handleDeleteGrade = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المادة؟'))) return;
    setLoading(true);
    try {
      await supabase.from('student_grades').delete().eq('id', id);
      fetchGrades();
      toast.success('تم حذف المادة');
    } catch (err) {
      toast.error('فشل حذف المادة');
    } finally {
      setLoading(false);
    }
  };

  const calculateAverage = () => {
    if (grades.length === 0) return 0;
    const total = grades.reduce((acc, curr) => acc + ((curr.theory_grade || 0) + (curr.practical_grade || 0)) / 2, 0);
    return (total / grades.length).toFixed(1);
  };

  if (loading && grades.length === 0) {
    return (
      <div className="max-w-5xl mx-auto pb-10" dir="rtl">
        <Card variant="elevated" className="p-8 text-center">
          <Skeleton variant="card" height="400px" className="w-full mx-auto" />
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto pb-10" dir="rtl">
        <ErrorState error={error} title="فشل تحميل الصفحة" onRetry={() => window.location.reload()} className="max-w-md mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-8" dir="rtl">
      
      {/* Header Section */}
      <Card variant="elevated" className="p-6 md:p-8 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 rounded-full blur-[80px] -z-10" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-8">
          <div className="flex-shrink-0">
            <Avatar profile={profile} size={100} editable={true} 
              onUpload={async (file) => { 
                setLoading(true); 
                try { 
                  await uploadAvatar(session.user.id, file); 
                  if(onUpdate) onUpdate(); 
                } finally { setLoading(false); } 
              }}
              onDelete={async (file) => { 
                setLoading(true); 
                try { 
                  await deleteAvatar(session.user.id); 
                  if(onUpdate) onUpdate(); 
                } finally { setLoading(false); } 
              }}
            />
          </div>

          <div className="flex-1 text-center md:text-right space-y-2">
            <div className="flex items-center justify-center md:justify-end gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${facultyColor.bg} ${facultyColor.dark}`}>
                {profile?.faculty_name || 'غير محدد'}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${facultyColor.bg} ${facultyColor.dark}`}>
                السنة {profile?.year || '-'}
              </span>
            </div>
            
            <h1 className="text-2xl md:text-3xl font-bold text-content tracking-tight">{profile?.full_name || 'طالب جديد'}</h1>
            <p className="text-sm text-content-muted">{profile?.current_stage} — {profile?.university}</p>
            <p className="text-xs text-content-subtle flex items-center justify-center md:justify-end gap-1">
              <Mail size={14} className="text-content-muted" /> {session?.user?.email}
            </p>
          </div>

          <div className="flex gap-3 justify-center md:justify-end">
            <button 
              onClick={() => setEditing(!editing)} 
              className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${editing ? 'bg-red-50 text-red-600 border border-red-100 hover:bg-red-100' : 'bg-brand text-white border border-brand hover:bg-brand-hover'}`}
            >
              {editing ? 'إلغاء' : 'تعديل البيانات'}
            </button>
          </div>
        </div>
      </Card>

      {/* Editing Form */}
      {editing && (
        <Card variant="elevated" className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <User size={20} className="text-brand" />
            <h3 className="font-bold text-content">تعديل المعلومات الأساسية</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="الاسم الكامل"
              value={form.full_name}
              onChange={e => setForm({...form, full_name: e.target.value})}
              placeholder="أدخل اسمك الكامل"
              required
            />
            <Input
              label="الجامعة"
              value={form.university}
              onChange={e => setForm({...form, university: e.target.value})}
              placeholder="اسم الجامعة"
            />
            <Input
              label="المرحلة الدراسية"
              value={form.current_stage}
              onChange={e => setForm({...form, current_stage: e.target.value})}
              placeholder="مثال: السنة الخامسة"
            />
            <Input
              label="الهدف الدراسي"
              value={form.score_goal}
              onChange={e => setForm({...form, score_goal: e.target.value})}
              placeholder="مثال: 90%"
            />
          </div>

          <div className="mt-6 flex justify-end">
            <Button variant="outline" onClick={() => setEditing(false)} className="px-6">
              إلغاء
            </Button>
            <Button variant="primary" onClick={handleSaveProfile} disabled={loading} loading={loading} className="px-8">
              <Save size={18} /> حفظ التعديلات
            </Button>
          </div>
        </Card>
      )}

      {/* Academic Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card variant="elevated" className="p-6 text-center border-t-4 border-t-brand">
          <div className="flex items-center justify-center gap-2 mb-3">
            <BookOpen size={20} className="text-brand" />
            <span className="text-xs font-bold text-content-muted uppercase">المواد المسجلة</span>
          </div>
          <div className="text-3xl font-bold text-content">{profile?.target_subjects?.length || 0}</div>
        </Card>

        <Card variant="elevated" className="p-6 text-center border-t-4 border-t-emerald-500">
          <div className="flex items-center justify-center gap-2 mb-3">
            <GraduationCap size={20} className="text-emerald-500" />
            <span className="text-xs font-bold text-content-muted uppercase">المعدل الأكاديمي</span>
          </div>
          <div className={`text-3xl font-bold ${calculateAverage() >= 90 ? 'text-emerald-600' : calculateAverage() >= 70 ? 'text-brand' : 'text-red-600'}`}>
            {calculateAverage()}%
          </div>
        </Card>

        <Card variant="elevated" className="p-6 text-center border-t-4 border-t-brand">
          <div className="flex items-center justify-center gap-2 mb-3">
            <ShieldCheck size={20} className="text-brand" />
            <span className="text-xs font-bold text-content-muted uppercase">الحالة</span>
          </div>
          <div className={`text-3xl font-bold ${profile?.status === 'active' ? 'text-brand' : 'text-red-500'}`}>
            {profile?.status === 'active' ? 'نشيط' : 'غير نشط'}
          </div>
        </Card>
      </div>

      {/* Grades Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Grade Form */}
        <Card variant="elevated" className="p-6 lg:col-span-1">
          <div className="flex items-center gap-2 mb-6">
            <Plus size={20} className="text-brand" />
            <h3 className="font-bold text-content">إضافة علامة مادة</h3>
          </div>
          
          <form onSubmit={handleAddGrade} className="space-y-4">
            <Input
              label="اسم المادة"
              value={newGrade.subject_name}
              onChange={e => setNewGrade({...newGrade, subject_name: e.target.value})}
              placeholder="مثال: تشريح"
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="العلامة النظرية"
                type="number"
                step="0.1"
                value={newGrade.theory_grade}
                onChange={e => setNewGrade({...newGrade, theory_grade: e.target.value})}
                required
              />
              <Input
                label="العلامة العملية"
                type="number"
                step="0.1"
                value={newGrade.practical_grade}
                onChange={e => setNewGrade({...newGrade, practical_grade: e.target.value})}
                required
              />
            </div>
            
            <Button variant="primary" type="submit" fullWidth loading={loading} className="px-6">
              إضافة المادة
            </Button>
          </form>
        </Card>

        {/* Grades List */}
        <Card variant="elevated" className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <GraduationCap size={20} className="text-brand" />
              <h3 className="font-bold text-content">سجلك الأكاديمي</h3>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-bold ${facultyColor.bg} ${facultyColor.dark}`}>
              المعدل: {calculateAverage()}%
            </div>
          </div>

          {grades.length === 0 ? (
            <EmptyState
              icon="📊"
              title="لا توجد علامات مضافة"
              description="ابدأ بإضافة علامات موادك الدراسية لتتبع أدائك الأكاديمي."
              className="mx-auto max-w-md"
              imageSize={60}
            />
          ) : (
            <div className="space-y-3">
              {grades.map(g => (
                <div key={g.id} className="p-3 rounded-xl bg-surface-soft border border-border flex items-center justify-between group">
                  <div className="flex-1">
                    <div className="font-semibold text-content text-sm">{g.subject_name}</div>
                    <div className="text-xs text-content-muted mt-1">
                      نظري: {g.theory_grade} | عملي: {g.practical_grade}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg text-content">{((g.theory_grade + g.practical_grade) / 2).toFixed(1)}</div>
                    <button 
                      onClick={() => handleDeleteGrade(g.id)} 
                      className="text-red-500 hover:bg-red-50 p-1.5 rounded-md transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

    {/* ألعاب المستخدم */}
    <div className="max-w-4xl mx-auto pb-12 space-y-6" dir="rtl">
      <h2 className="text-xl font-bold text-content mb-3">ألعابي</h2>
      <GameStats userId={session?.user?.id} profile={profile} />
      <div className="border-t border-border pt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-content">نتائج الألعاب</h3>
        </div>
        <GameHistory userId={session?.user?.id} onBack={() => {}} />
      </div>
    </div>
    </div>
  );
}