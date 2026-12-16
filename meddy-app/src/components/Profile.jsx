import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Avatar from './Avatar';
import { uploadAvatar, deleteAvatar } from '../lib/avatar';
import {
  Plus, Trash2, Save, User, GraduationCap, Mail, ShieldCheck, Pencil, X,
  Volume2, VolumeX, Vibrate, VibrateOff, BarChart3, Download, Smartphone,
  CheckCircle2, Share2, RotateCcw, CloudUpload, Waves, KeyRound, Eye, EyeOff, Upload,
} from 'lucide-react';
import { Page, PageHeader, Panel, Badge, ProgressBar } from './ui/Page';
import Button from './ui/Button';
import Input from './ui/Input';
import EmptyState from './ui/EmptyState';
import Skeleton from './ui/Skeleton';
import Disclosure from './ui/Disclosure';
import ToggleRow from './ui/ToggleRow';
import PushToggle from './PushToggle';
import { toast, confirmDialog } from '../lib/toast';
import { friendlyAction } from '../lib/friendlyError';
import { useFeedback } from '../hooks/useFeedback';
import useInstallPrompt from '../hooks/useInstallPrompt';
import { isSoundMuted } from '../lib/sound';
import { isAnalyticsEnabled, setAnalyticsEnabled, track } from '../lib/analytics';
import { resetLocalProgress } from '../lib/resetLocal';
import { exportLocalData, downloadJson } from '../lib/exportData';
import { parseExport, restoreExport, IMPORT_ERRORS } from '../lib/importData';
import { outboxSize } from '../lib/outbox';
import { flushLessonQueue } from '../features/learn/sync';
import { isMotionReduced, setMotionReduced } from '../lib/motionPref';
import { listSubjectPacks, removeSubjectPack } from '../content/library';
import { authErrorMessage } from '../lib/authErrors';
import { validateNewPassword, MIN_PASSWORD } from '../lib/passwords';

/**
 * حسابي — هوية + علامات، والإعدادات خلف قسم واحد.
 */
export default function Profile({ profile, session, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [grades, setGrades] = useState([]);
  const [newGrade, setNewGrade] = useState({ subject_name: '', year: profile?.year || '', theory_grade: '', practical_grade: '' });
  const [error, setError] = useState(null);
  const [pendingSync, setPendingSync] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [packs, setPacks] = useState(() => listSubjectPacks());
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pw, setPw] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');

  const fb = useFeedback();
  const [muted, setMutedState] = useState(isSoundMuted);
  const [analyticsOn, setAnalyticsOn] = useState(isAnalyticsEnabled);
  const [reduceMotion, setReduceMotionState] = useState(isMotionReduced);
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

  // كم نتيجة تنتظر الشبكة؟ نحدّثها عندما يتغيّر التقدّم أو يعود الاتصال.
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) {
      setPendingSync(0);
      return undefined;
    }
    const refresh = () => setPendingSync(outboxSize(uid));
    refresh();
    window.addEventListener('meddy-progress-change', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('meddy-progress-change', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [session?.user?.id]);

  const fetchGrades = async () => {
    try {
      const { data, error } = await supabase.from('student_grades').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false });
      if (error) throw error;
      if (data) setGrades(data);
    } catch (err) {
      setError(friendlyAction('تحميل علاماتك الدراسية', err));
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.from('profiles').update(form).eq('id', session.user.id);
      if (error) throw error;
      setEditing(false);
      if (onUpdate) onUpdate();
    } catch (err) {
      setError(friendlyAction('حفظ التعديلات', err));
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
      if (error) throw error;
      setNewGrade({ subject_name: '', year: profile?.year || '', theory_grade: '', practical_grade: '' });
      setShowAdd(false);
      fetchGrades();
    } catch (err) {
      setError(friendlyAction('إضافة المادة', err));
    }
  };

  const handleDeleteGrade = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المادة؟'))) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('student_grades').delete().eq('id', id);
      if (error) throw error;
      fetchGrades();
      toast.success('تم حذف المادة');
    } catch (err) {
      toast.error(friendlyAction('حذف المادة', err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetProgress = async () => {
    if (!(await confirmDialog(
      'سيُمسح تقدّمك على هذا الجهاز: XP، السلسلة، المراجعة، والأخطاء. حسابك يبقى كما هو.\n\nهل تريد المتابعة؟',
    ))) return;
    const { ok } = resetLocalProgress();
    track('progress_reset', { ok });
    if (!ok) {
      toast.error('تعذّر مسح بعض البيانات');
      return;
    }
    toast.success('أُعيد ضبط التقدّم');
    // إعادة التحميل تضمن أن كل الشاشات تقرأ الحالة الجديدة.
    setTimeout(() => {
      try { window.location.reload(); } catch {}
    }, 450);
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (pwBusy) return;
    const issue = validateNewPassword(pw, pwConfirm);
    if (issue) {
      setPwError(issue === 'short'
        ? `كلمة المرور ${MIN_PASSWORD} أحرف على الأقل.`
        : 'الكلمتان غير متطابقتين.');
      return;
    }
    setPwError('');
    setPwBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: pw });
      if (err) throw err;
      toast.success('تم تحديث كلمة المرور');
      track('password_updated', { from: 'settings' });
      setShowPasswordForm(false);
      setPw('');
      setPwConfirm('');
      setPwShow(false);
    } catch (err) {
      setPwError(authErrorMessage(err));
    } finally {
      setPwBusy(false);
    }
  };

  const closePasswordForm = () => {
    setShowPasswordForm(false);
    setPw('');
    setPwConfirm('');
    setPwError('');
    setPwShow(false);
  };

  const handleRemovePack = async (subjectId) => {
    await removeSubjectPack(subjectId);
    setPacks(listSubjectPacks());
    toast.info('أُزيلت الحزمة من هذا الجهاز');
  };

  const handleFlushSync = async () => {
    const uid = session?.user?.id;
    if (!uid || syncing) return;
    setSyncing(true);
    try {
      const { sent, left } = await flushLessonQueue(uid);
      setPendingSync(left);
      track('sync_flush', { sent, left });
      if (sent > 0 && left === 0) toast.success('تمت مزامنة نتائجك');
      else if (sent > 0) toast.success(`أُرسلت ${sent} وبقي ${left}`);
      else toast.error('تعذّرت المزامنة الآن');
    } finally {
      setSyncing(false);
    }
  };

  const handleExportData = () => {
    const payload = exportLocalData();
    const ok = downloadJson(payload, `meddy-buddy-${payload.exportedAt.slice(0, 10)}.json`);
    track('data_export', { ok });
    if (ok) toast.success('نزّلنا نسخة من بياناتك');
    else toast.error('تعذّر إنشاء الملف');
  };

  const handleRestoreFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    let text = '';
    try {
      text = await file.text();
    } catch {
      toast.error('تعذّرت قراءة الملف');
      return;
    }
    const parsed = parseExport(text);
    if (!parsed.ok) {
      track('data_restore', { ok: false, reason: parsed.reason });
      toast.error(IMPORT_ERRORS[parsed.reason] || 'ملف غير صالح');
      return;
    }
    if (!(await confirmDialog('سيستبدل هذا الملف تقدّمك الحالي على هذا الجهاز. متابعة؟'))) return;
    const res = restoreExport(parsed.data);
    track('data_restore', { ok: res.ok });
    if (!res.ok) {
      toast.error('تعذّرت الاستعادة');
      return;
    }
    toast.success('استُعيدت بياناتك');
    setTimeout(() => {
      try { window.location.reload(); } catch {}
    }, 450);
  };

  const calculateAverage = () => {
    if (grades.length === 0) return 0;
    const total = grades.reduce((acc, curr) => acc + ((curr.theory_grade || 0) + (curr.practical_grade || 0)) / 2, 0);
    return (total / grades.length).toFixed(1);
  };

  const hasGrades = grades.length > 0;
  const average = Number(calculateAverage());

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
        actions={(
          <Button
            variant={editing ? 'outline' : 'primary'}
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? <X size={15} /> : <Pencil size={15} />}
            {editing ? 'إلغاء' : 'تعديل البيانات'}
          </Button>
        )}
      />

      {error && (
        <div role="alert" className="rounded-lg border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-xs font-medium text-warn">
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
              <h2 className="truncate text-xl font-bold text-content">{profile?.full_name || 'طالب جديد'}</h2>
              {profile?.status === 'active' && (
                <Badge tone="success"><ShieldCheck size={12} /> نشط</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-content-muted">
              {[profile?.faculty_name, profile?.year ? `السنة ${profile.year}` : null].filter(Boolean).join(' · ') || 'أكمل بياناتك من تعديل البيانات'}
            </p>
            <p className="mt-1 truncate text-xs text-content-subtle">
              {[profile?.current_stage, profile?.university, session?.user?.email].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      </Panel>

      {/* نموذج التعديل */}
      {editing && (
        <Panel className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-content">
            <User size={17} className="text-brand" /> المعلومات الأساسية
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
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
              <Save size={15} /> حفظ
            </Button>
          </div>
        </Panel>
      )}

      {/* سجلك الأكاديمي */}
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold text-content">
              <GraduationCap size={17} className="text-brand" /> سجلك الأكاديمي
            </h2>
            <p className="mt-0.5 text-xs text-content-muted">
              {hasGrades ? `${grades.length} مادة · المعدل ${average}%` : 'لم تسجّل علامات بعد'}
            </p>
          </div>
          <Button
            size="sm"
            variant={showAdd ? 'outline' : 'primary'}
            onClick={() => setShowAdd((v) => !v)}
          >
            {showAdd ? <X size={15} /> : <Plus size={15} />}
            {showAdd ? 'إلغاء' : 'إضافة مادة'}
          </Button>
        </div>

        {showAdd && (
          <form onSubmit={handleAddGrade} className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-soft p-4 sm:grid-cols-2">
            <Input
              label="اسم المادة"
              value={newGrade.subject_name}
              onChange={(e) => setNewGrade({ ...newGrade, subject_name: e.target.value })}
              placeholder="مثال: تشريح"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="النظري"
                type="number"
                step="0.1"
                value={newGrade.theory_grade}
                onChange={(e) => setNewGrade({ ...newGrade, theory_grade: e.target.value })}
                required
              />
              <Input
                label="العملي"
                type="number"
                step="0.1"
                value={newGrade.practical_grade}
                onChange={(e) => setNewGrade({ ...newGrade, practical_grade: e.target.value })}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button variant="primary" type="submit" size="sm" fullWidth loading={loading}>
                <Plus size={15} /> إضافة المادة
              </Button>
            </div>
          </form>
        )}

        {!hasGrades ? (
          !showAdd && (
            <div className="mt-4">
              <EmptyState
                icon={BarChart3}
                title="لا توجد علامات مضافة"
                description="أضف علامات موادك لمتابعة معدلك."
                actionLabel="إضافة مادة"
                onAction={() => setShowAdd(true)}
                className="mx-auto max-w-md"
                imageSize={48}
              />
            </div>
          )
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

      {/* الإعدادات */}
      <Disclosure
        icon={ShieldCheck}
        title="الإعدادات"
        description="الصوت والإحساس والخصوصية والتثبيت"
      >
        <div className="space-y-3">
          <ToggleRow
            icon={muted ? VolumeX : Volume2}
            on={!muted}
            label="الأصوات"
            hint="نقرة ونجاح وخطأ خفيفة"
            onToggle={() => {
              const next = !muted;
              setMutedState(next);
              fb.setMuted(next);
            }}
          />
          <ToggleRow
            icon={fb.enabled ? Vibrate : VibrateOff}
            on={fb.enabled}
            label="الإحساس"
            hint="استجابة لمسية عند الضغط"
            onToggle={fb.toggle}
          />
          <ToggleRow
            icon={Waves}
            on={reduceMotion}
            label="تقليل الحركة"
            hint="أوقف الأنيميشن والانتقالات"
            onToggle={() => {
              const next = !reduceMotion;
              setReduceMotionState(next);
              setMotionReduced(next);
            }}
          />
          <ToggleRow
            icon={BarChart3}
            on={analyticsOn}
            label="تحليلات مجهولة"
            hint="أداء وأخطاء مجمّعة بلا بيانات شخصية"
            onToggle={() => {
              const next = !analyticsOn;
              setAnalyticsOn(next);
              setAnalyticsEnabled(next);
            }}
          />

          <div className="border-t border-border pt-3">
            {!showPasswordForm ? (
              <button
                type="button"
                onClick={() => setShowPasswordForm(true)}
                className="flex w-full items-center gap-3 rounded-xl px-1 py-2 text-right transition-colors hover:text-brand-ink"
              >
                <KeyRound size={18} className="shrink-0 text-content-subtle" />
                <span className="text-sm font-semibold text-content">تغيير كلمة المرور</span>
              </button>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-3">
                <div className="text-sm font-semibold text-content">كلمة مرور جديدة</div>
                <Input
                  label="كلمة المرور"
                  type={pwShow ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  required
                  minLength={MIN_PASSWORD}
                  trailing={(
                    <button
                      type="button"
                      onClick={() => setPwShow((v) => !v)}
                      aria-label={pwShow ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      aria-pressed={pwShow}
                      className="rounded-md p-1.5 text-content-subtle transition-colors hover:text-content"
                    >
                      {pwShow ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  )}
                />
                <Input
                  label="تأكيد كلمة المرور"
                  type={pwShow ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={pwConfirm}
                  onChange={(e) => setPwConfirm(e.target.value)}
                  required
                  minLength={MIN_PASSWORD}
                />
                {pwError && (
                  <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                    {pwError}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Button type="submit" size="sm" loading={pwBusy} disabled={pwBusy}>
                    <ShieldCheck size={15} /> حفظ
                  </Button>
                  <button
                    type="button"
                    onClick={closePasswordForm}
                    className="text-xs font-semibold text-content-muted hover:text-content"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}
          </div>

          <PushToggle userId={session?.user?.id} />

          {packs.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-content">محتوى دون اتصال</div>
                <span className="text-[11px] text-content-subtle nums">
                  {packs.reduce((sum, pack) => sum + pack.count, 0)} سؤال
                </span>
              </div>
              {packs.map((pack) => (
                <div key={pack.subjectId} className="flex items-center gap-2 rounded-lg bg-surface-soft px-3 py-2">
                  <CheckCircle2 size={15} className="shrink-0 text-accent" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-content">
                      {pack.title || pack.subjectId}
                    </div>
                    <div className="text-[11px] text-content-subtle nums">{pack.count} سؤال</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePack(pack.subjectId)}
                    className="shrink-0 rounded-md p-1.5 text-content-subtle transition-colors hover:text-danger"
                    aria-label={`إزالة حزمة ${pack.title || pack.subjectId}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {pendingSync > 0 && (
            <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3">
              <CloudUpload size={18} className="shrink-0 text-warn-ink" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-content">نتائج بانتظار المزامنة</div>
                <div className="text-xs text-content-subtle" role="status">
                  {pendingSync} جلسة لم تُرفع بعد
                </div>
              </div>
              <button
                type="button"
                onClick={handleFlushSync}
                disabled={syncing}
                className="shrink-0 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-content transition-colors hover:bg-surface-soft disabled:opacity-50"
              >
                {syncing ? 'جارٍ…' : 'أرسل الآن'}
              </button>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <button
              type="button"
              onClick={handleResetProgress}
              className="flex w-full items-center gap-3 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-right transition-colors hover:bg-danger/10"
            >
              <RotateCcw size={18} className="shrink-0 text-danger" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-danger">إعادة ضبط التقدّم</span>
                <span className="block text-xs text-content-subtle">يمسح XP والسلسلة والمراجعة على هذا الجهاز</span>
              </span>
            </button>
            <button
              type="button"
              onClick={handleExportData}
              className="mt-2 flex w-full items-center gap-2 rounded-xl border border-border bg-surface-soft px-4 py-2.5 text-xs font-semibold text-content-muted transition-colors hover:text-content"
            >
              <Download size={15} /> تنزيل نسخة من بياناتي (JSON)
            </button>
            <label className="mt-2 flex w-full cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface-soft px-4 py-2.5 text-xs font-semibold text-content-muted transition-colors hover:text-content focus-within:ring-2 focus-within:ring-brand/30">
              <Upload size={15} /> استعادة من نسخة
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={handleRestoreFile}
              />
            </label>
          </div>

          <a
            href="/privacy.html"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-semibold text-brand hover:underline"
          >
            اقرأ سياسة الخصوصية
          </a>

          {(canInstall || installed || isIOS) && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                {installed ? (
                  <CheckCircle2 size={20} className="shrink-0 text-accent" />
                ) : (
                  <Smartphone size={20} className="shrink-0 text-brand" />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-content">
                    {installed ? 'التطبيق مثبّت' : 'ثبّت التطبيق'}
                  </div>
                  <div className="text-xs text-content-subtle">
                    {installed
                      ? 'يعمل كتطبيق مستقل على جهازك'
                      : canInstall
                        ? 'افتحه من الشاشة الرئيسية دون متصفح'
                        : 'على iPhone: مشاركة ثم «إضافة إلى الشاشة الرئيسية»'}
                  </div>
                </div>
              </div>
              {!installed && canInstall && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Download size={15} />}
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

          <div className="flex items-center gap-1.5 border-t border-border pt-3 text-xs text-content-subtle">
            <Mail size={13} /> {session?.user?.email}
          </div>
        </div>
      </Disclosure>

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

