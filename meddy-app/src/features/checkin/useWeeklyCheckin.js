import { useEffect, useState } from 'react';
import { Minus, TrendingUp, TrendingDown } from 'lucide-react';
import {
  saveWeeklyReport,
  listWeeklyReports,
  deleteWeeklyReport,
  hasCurrentWeekReport,
  computeAccuracy,
} from '../../lib/weeklyCheckin';
import { toast, confirmDialog } from '../../lib/toast';
import { friendlyAction } from '../../lib/friendlyError';
import { EMPTY_FORM } from './checkinMeta';

/**
 * useWeeklyCheckin — منطق «التقرير الأسبوعي»: جلب التقارير وحالة الأسبوع الحالي،
 * نموذج الإدخال وحفظه، الحذف، واتجاه الدقة بين الأسابيع.
 */
export default function useWeeklyCheckin({ session }) {
  const [stage, setStage] = useState('list');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reports, setReports] = useState([]);
  const [currentWeekDone, setCurrentWeekDone] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const userId = session?.user?.id;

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

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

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
      toast.error(friendlyAction('حفظ التقرير', err));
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
      toast.error(friendlyAction('حذف التقرير', err));
    }
  };

  const getTrend = (index) => {
    if (index >= reports.length - 1) return null;
    const diff = computeAccuracy(reports[index]) - computeAccuracy(reports[index + 1]);
    if (Math.abs(diff) < 5) return { Icon: Minus, color: 'text-content-muted', text: 'ثابت' };
    if (diff > 0) return { Icon: TrendingUp, color: 'text-accent', text: `+${diff}%` };
    return { Icon: TrendingDown, color: 'text-danger', text: `${diff}%` };
  };

  return {
    stage, setStage, loading, saving, reports, currentWeekDone, form,
    upd, toggleSubject, handleSubmit, handleDelete, getTrend,
  };
}
