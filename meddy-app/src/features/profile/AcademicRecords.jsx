import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus, X, Trash2, GraduationCap, BarChart3, RefreshCw,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Panel, ProgressBar } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import EmptyState from '../../components/ui/EmptyState';
import { toast, confirmDialog } from '../../lib/toast';
import { friendlyAction } from '../../lib/friendlyError';

/**
 * AcademicRecords — السجل الأكاديمي: جلب العلامات وإضافتها وحذفها.
 * حالات التحميل والخطأ محلية باللوحة كي لا تُخفي الصفحة كلها عند أول جلب أو حفظ.
 */
export default function AcademicRecords({ session, defaultYear }) {
  const userId = session?.user?.id;
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [formError, setFormError] = useState('');
  const [newGrade, setNewGrade] = useState({
    subject_name: '',
    year: defaultYear || '',
    theory_grade: '',
    practical_grade: '',
  });

  const fetchGrades = useCallback(async () => {
    if (!userId) {
      setGrades([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const { data, error } = await supabase
        .from('student_grades')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setGrades(data || []);
    } catch (err) {
      setLoadError(friendlyAction('تحميل علاماتك الدراسية', err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchGrades();
  }, [fetchGrades]);

  const handleAddGrade = async (e) => {
    e.preventDefault();
    if (busy) return;
    const subject = newGrade.subject_name.trim();
    const theory = Number(newGrade.theory_grade);
    const practical = Number(newGrade.practical_grade);
    if (!subject) {
      setFormError('اكتب اسم المادة.');
      return;
    }
    if (!Number.isFinite(theory) || theory < 0 || theory > 100
      || !Number.isFinite(practical) || practical < 0 || practical > 100) {
      setFormError('العلامة بين 0 و100.');
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      const { error } = await supabase.from('student_grades').insert([{
        user_id: userId,
        subject_name: subject,
        year: parseInt(newGrade.year, 10) || parseInt(defaultYear, 10) || 1,
        theory_grade: theory,
        practical_grade: practical,
      }]);
      if (error) throw error;
      setNewGrade({ subject_name: '', year: defaultYear || '', theory_grade: '', practical_grade: '' });
      setShowAdd(false);
      toast.success('أضفت المادة');
      await fetchGrades();
    } catch (err) {
      setFormError(friendlyAction('إضافة المادة', err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGrade = async (id) => {
    if (busy) return;
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المادة؟'))) return;
    setBusy(true);
    try {
      const { error } = await supabase.from('student_grades').delete().eq('id', id);
      if (error) throw error;
      toast.success('حذفنا المادة');
      await fetchGrades();
    } catch (err) {
      toast.error(friendlyAction('حذف المادة', err));
    } finally {
      setBusy(false);
    }
  };

  const hasGrades = grades.length > 0;
  const average = hasGrades
    ? (grades.reduce((acc, curr) => acc + ((curr.theory_grade || 0) + (curr.practical_grade || 0)) / 2, 0) / grades.length).toFixed(1)
    : 0;

  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-bold text-content">
            <GraduationCap size={17} className="text-brand" /> سجلك الأكاديمي
          </h2>
          <p className="mt-0.5 text-xs text-content-muted">
            {loading
              ? 'جارٍ تحميل علاماتك...'
              : hasGrades
                ? `${grades.length} مادة · المعدل ${average}%`
                : 'لم تسجّل علامات بعد'}
          </p>
        </div>
        <Button
          size="sm"
          variant={showAdd ? 'outline' : 'primary'}
          onClick={() => {
            setShowAdd((v) => !v);
            setFormError('');
          }}
          aria-expanded={showAdd}
          aria-controls="academic-grade-form"
        >
          {showAdd ? <X size={15} /> : <Plus size={15} />}
          {showAdd ? 'إلغاء' : 'إضافة مادة'}
        </Button>
      </div>

      {showAdd && (
        <form
          id="academic-grade-form"
          onSubmit={handleAddGrade}
          className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-soft p-4 sm:grid-cols-2"
        >
          {formError && (
            <div role="alert" className="sm:col-span-2 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2 text-xs font-medium text-danger">
              {formError}
            </div>
          )}
          <Input
            label="اسم المادة"
            value={newGrade.subject_name}
            onChange={(e) => setNewGrade({ ...newGrade, subject_name: e.target.value })}
            placeholder="مثال: تشريح"
            maxLength={80}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="النظري"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.1"
              value={newGrade.theory_grade}
              onChange={(e) => setNewGrade({ ...newGrade, theory_grade: e.target.value })}
              required
            />
            <Input
              label="العملي"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.1"
              value={newGrade.practical_grade}
              onChange={(e) => setNewGrade({ ...newGrade, practical_grade: e.target.value })}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Button variant="primary" type="submit" size="sm" fullWidth loading={busy} disabled={busy}>
              <Plus size={15} /> إضافة المادة
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div role="status" aria-live="polite" className="mt-4 space-y-2">
          <span className="sr-only">جارٍ تحميل علاماتك...</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-surface-soft" aria-hidden="true" />
          ))}
        </div>
      ) : loadError ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-xs font-medium text-danger">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={fetchGrades}
            className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-surface-card px-2.5 py-1.5 font-semibold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
          >
            <RefreshCw size={13} /> إعادة المحاولة
          </button>
        </div>
      ) : !hasGrades ? (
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
                  <span className={`nums text-sm font-bold ${avg >= 90 ? 'text-accent-ink' : avg >= 70 ? 'text-brand-ink' : 'text-danger-ink'}`}>
                    {avg.toFixed(1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteGrade(g.id)}
                    disabled={busy}
                    aria-label={`حذف ${g.subject_name}`}
                    className="rounded-md p-1.5 text-content-subtle transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 disabled:opacity-50"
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
  );
}
