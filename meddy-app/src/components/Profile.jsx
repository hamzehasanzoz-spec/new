import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Avatar from './Avatar';
import { uploadAvatar, deleteAvatar } from '../lib/avatar';
import {
  Plus, Trash2, Save, User, BookOpen, GraduationCap, Mail, ShieldCheck, Pencil, X,
  Volume2, VolumeX, Vibrate, VibrateOff, BarChart3, Download, Smartphone, CheckCircle2, Share2,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge, ProgressBar,
} from './ui/Page';
import Button from './ui/Button';
import Input from './ui/Input';
import EmptyState from './ui/EmptyState';
import Skeleton from './ui/Skeleton';
import { toast, confirmDialog } from '../lib/toast';
import { useFeedback } from '../hooks/useFeedback';
import useInstallPrompt from '../hooks/useInstallPrompt';
import { isSoundMuted } from '../lib/sound';
import { isAnalyticsEnabled, setAnalyticsEnabled } from '../lib/analytics';

export default function Profile({ profile, session, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [grades, setGrades] = useState([]);
  const [newGrade, setNewGrade] = useState({ subject_name: '', year: profile?.year || '', theory_grade: '', practical_grade: '' });
  const [error, setError] = useState(null);

  const fb = useFeedback();
  const [muted, setMutedState] = useState(isSoundMuted);
  const [analyticsOn, setAnalyticsOn] = useState(isAnalyticsEnabled);
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const isIOS = typeof navigator !== 'undefined'
    && (/iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    university: profile?.university || '',
    current_stage: profile?.current_stage || '',
    score_goal: profile?.score_goal || '',
  });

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

  const hasGrades = grades.length > 0;
  const average = Number(calculateAverage());
  const averageTone = !hasGrades ? 'text-content-muted' : average >= 90 ? 'text-accent' : average >= 70 ? 'text-brand' : 'text-danger';

  if (loading && grades.length === 0) {
    return (
      <Page>
        <Skeleton variant="card" height="320px" className="w-full" />
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="حسابي"
        description="بياناتك الأكاديمية وعلاماتك الدراسية في مكان واحد."
        actions={(
          <Button
            variant={editing ? 'outline' : 'primary'}
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? <X size={15} /> : <Pencil size={15} />}
            {editing ? 'إلغاء التعديل' : 'تعديل البيانات'}
          </Button>
        )}
      />

      {error && (
        <div className="rounded-lg border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-xs font-medium text-warn">
          {error}
        </div>
      )}

      {/* بطاقة الهوية */}
      <Panel className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex justify-center sm:justify-start">
            <Avatar
              profile={profile}
              size={88}
              editable
              onUpload={async (file) => {
                setLoading(true);
                try {
                  await uploadAvatar(session.user.id, file);
                  if (onUpdate) onUpdate();
                } finally { setLoading(false); }
              }}
              onDelete={async () => {
                setLoading(true);
                try {
                  await deleteAvatar(session.user.id);
                  if (onUpdate) onUpdate();
                } finally { setLoading(false); }
              }}
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-right">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-xl font-bold text-content">{profile?.full_name || 'طالب جديد'}</h2>
              <Badge tone="brand">{profile?.faculty_name || 'كلية غير محددة'}</Badge>
              <Badge>السنة {profile?.year || '—'}</Badge>
              <Badge tone={profile?.status === 'active' ? 'success' : 'danger'}>
                <ShieldCheck size={12} /> {profile?.status === 'active' ? 'نشط' : 'غير نشط'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-content-muted">
              {[profile?.current_stage, profile?.university].filter(Boolean).join(' — ') || 'لم تُضف بيانات الجامعة بعد'}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-content-subtle sm:justify-start">
              <Mail size={13} /> {session?.user?.email}
            </p>
          </div>
        </div>
      </Panel>

      {/* الإعدادات: الصوت + الإحساس */}
      <Panel className="p-5">
        <SectionHeader icon={ShieldCheck} title="الإعدادات" />
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
            <div className="flex items-center gap-3">
              {muted ? <VolumeX size={20} className="text-content-muted" /> : <Volume2 size={20} className="text-brand" />}
              <div>
                <div className="text-sm font-semibold text-content">الأصوات</div>
                <div className="text-xs text-content-subtle">نقرة ونجاح وخطأ خفيفة</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!muted}
              aria-label="الأصوات"
              onClick={() => {
                const next = !muted;
                setMutedState(next);
                fb.setMuted(next);
              }}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${!muted ? 'bg-brand' : 'bg-border'}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${!muted ? 'right-0.5' : 'left-0.5'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
            <div className="flex items-center gap-3">
              {fb.enabled ? <Vibrate size={20} className="text-brand" /> : <VibrateOff size={20} className="text-content-muted" />}
              <div>
                <div className="text-sm font-semibold text-content">الإحساس (الاهتزاز)</div>
                <div className="text-xs text-content-subtle">استجابة لمسية عند الضغط</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={fb.enabled}
              aria-label="الإحساس"
              onClick={fb.toggle}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${fb.enabled ? 'bg-brand' : 'bg-border'}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${fb.enabled ? 'right-0.5' : 'left-0.5'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
            <div className="flex items-center gap-3">
              <BarChart3 size={20} className={analyticsOn ? 'text-brand' : 'text-content-muted'} />
              <div>
                <div className="text-sm font-semibold text-content">تحليلات مجهولة</div>
                <div className="text-xs text-content-subtle">أداء وأخطاء مجمّعة — بلا بيانات شخصية</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={analyticsOn}
              aria-label="تحليلات مجهولة"
              onClick={() => {
                const next = !analyticsOn;
                setAnalyticsOn(next);
                setAnalyticsEnabled(next);
              }}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${analyticsOn ? 'bg-brand' : 'bg-border'}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${analyticsOn ? 'right-0.5' : 'left-0.5'}`} />
            </button>
          </div>

          <a
            href="/privacy.html"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-semibold text-brand hover:underline"
          >
            اقرأ سياسة الخصوصية
          </a>

          {/* تثبيت التطبيق (PWA) */}
          {(canInstall || installed || isIOS) && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3">
              <div className="flex items-center gap-3">
                {installed ? (
                  <CheckCircle2 size={20} className="text-accent" />
                ) : (
                  <Smartphone size={20} className="text-brand" />
                )}
                <div>
                  <div className="text-sm font-semibold text-content">
                    {installed ? 'التطبيق مثبّت' : 'ثبّت التطبيق'}
                  </div>
                  <div className="text-xs text-content-subtle">
                    {installed
                      ? 'يعمل الآن كتطبيق مستقل على جهازك'
                      : canInstall
                        ? 'افتح MEDDY BUDDY من الشاشة الرئيسية دون متصفح'
                        : 'على iPhone: مشاركة ثم «إضافة إلى الشاشة الرئيسية»'}
                  </div>
                </div>
              </div>
              {!installed && canInstall && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={Download}
                  onClick={async () => {
                    fb.tap();
                    const outcome = await promptInstall();
                    if (outcome === 'accepted') toast.success('تم تثبيت التطبيق');
                  }}
                >
                  تثبيت
                </Button>
              )}
              {!installed && !canInstall && isIOS && (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1.5 text-[11px] font-semibold text-content-muted">
                  <Share2 size={13} /> مشاركة
                </span>
              )}
            </div>
          )}
        </div>
      </Panel>

      {/* نموذج التعديل */}
      {editing && (
        <Panel className="p-5">
          <SectionHeader icon={User} title="تعديل المعلومات الأساسية" />
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <Input
              label="الاسم الكامل"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="أدخل اسمك الكامل"
              required
            />
            <Input
              label="الجامعة"
              value={form.university}
              onChange={(e) => setForm({ ...form, university: e.target.value })}
              placeholder="اسم الجامعة"
            />
            <Input
              label="المرحلة الدراسية"
              value={form.current_stage}
              onChange={(e) => setForm({ ...form, current_stage: e.target.value })}
              placeholder="مثال: السنة الخامسة"
            />
            <Input
              label="الهدف الدراسي"
              value={form.score_goal}
              onChange={(e) => setForm({ ...form, score_goal: e.target.value })}
              placeholder="مثال: 90%"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>إلغاء</Button>
            <Button variant="primary" size="sm" onClick={handleSaveProfile} disabled={loading} loading={loading}>
              <Save size={15} /> حفظ التعديلات
            </Button>
          </div>
        </Panel>
      )}

      {/* ملخص أكاديمي */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Panel className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-content-muted">المواد المسجلة</span>
            <BookOpen size={16} className="text-brand" />
          </div>
          <div className="mt-1 text-2xl font-bold text-content nums">{profile?.target_subjects?.length || 0}</div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-content-muted">المعدل الأكاديمي</span>
            <GraduationCap size={16} className="text-accent" />
          </div>
          <div className={`mt-1 text-2xl font-bold nums ${averageTone}`}>{hasGrades ? `${average}%` : '—'}</div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-content-muted">المواد المضافة</span>
            <ShieldCheck size={16} className="text-brand" />
          </div>
          <div className="mt-1 text-2xl font-bold text-content nums">{grades.length}</div>
        </Panel>
      </div>

      {/* العلامات */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="p-5 lg:col-span-1">
          <SectionHeader icon={Plus} title="إضافة علامة مادة" />
          <form onSubmit={handleAddGrade} className="mt-4 space-y-3">
            <Input
              label="اسم المادة"
              value={newGrade.subject_name}
              onChange={(e) => setNewGrade({ ...newGrade, subject_name: e.target.value })}
              placeholder="مثال: تشريح"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="العلامة النظرية"
                type="number"
                step="0.1"
                value={newGrade.theory_grade}
                onChange={(e) => setNewGrade({ ...newGrade, theory_grade: e.target.value })}
                required
              />
              <Input
                label="العلامة العملية"
                type="number"
                step="0.1"
                value={newGrade.practical_grade}
                onChange={(e) => setNewGrade({ ...newGrade, practical_grade: e.target.value })}
                required
              />
            </div>
            <Button variant="primary" type="submit" size="sm" fullWidth loading={loading}>
              إضافة المادة
            </Button>
          </form>
        </Panel>

        <Panel className="p-5 lg:col-span-2">
          <SectionHeader
            icon={GraduationCap}
            title="سجلك الأكاديمي"
            actions={<Badge tone="brand">المعدل {hasGrades ? `${average}%` : '—'}</Badge>}
          />

          {grades.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={BarChart3}
                title="لا توجد علامات مضافة"
                description="ابدأ بإضافة علامات موادك الدراسية لتتبع أدائك الأكاديمي."
                className="mx-auto max-w-md"
                imageSize={56}
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border">
              {grades.map((g) => {
                const avg = ((g.theory_grade || 0) + (g.practical_grade || 0)) / 2;
                return (
                  <div key={g.id} className="flex items-center gap-3 px-3.5 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-content">{g.subject_name}</div>
                      <div className="mt-0.5 text-[11px] text-content-muted">
                        نظري <span className="nums">{g.theory_grade}</span> · عملي <span className="nums">{g.practical_grade}</span>
                      </div>
                      <ProgressBar value={avg} className="mt-2 max-w-[220px]" tone={avg >= 70 ? 'bg-brand-gradient' : 'bg-danger'} />
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className={`nums text-sm font-bold ${avg >= 90 ? 'text-accent' : avg >= 70 ? 'text-brand' : 'text-danger'}`}>
                        {avg.toFixed(1)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteGrade(g.id)}
                        aria-label={`حذف ${g.subject_name}`}
                        className="rounded-md p-1.5 text-content-subtle transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>

      <div className="pb-2 text-center text-[11px] text-content-subtle">
        MEDDY BUDDY · الإصدار {typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0'}
        {' · '}
        <a href="/privacy.html" target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
          الخصوصية
        </a>
      </div>
    </Page>
  );
}
