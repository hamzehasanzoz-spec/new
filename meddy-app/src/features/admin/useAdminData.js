import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { toast, confirmDialog } from '../../lib/toast';
import { friendlyAction } from '../../lib/friendlyError';
import { apiUrl } from '../../lib/api';

/**
 * useAdminData — مصدر واحد لبيانات لوحة الإدارة وعملياتها.
 * يفصل الجلب والتعديل عن العرض كي تبقى الشاشة منسّقاً رفيعاً.
 */
export default function useAdminData() {
  const [stats, setStats] = useState({ users: 0, waitlist: 0, documents: 0 });
  const [waitlist, setWaitlist] = useState([]);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [allUsers, setAllUsers] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [allDocs, setAllDocs] = useState([]);
  const [professors, setProfessors] = useState([]);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      // 1. الإحصائيات
      const { count: usersCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const { count: waitlistCount } = await supabase.from('waitlist').select('*', { count: 'exact', head: true });

      // 2. قائمة الانتظار
      const { data: waitlistData } = await supabase.from('waitlist').select('*').order('created_at', { ascending: false });

      // 3. الملفات قيد المراجعة
      const { data: docsData } = await supabase.from('documents').select('*').eq('status', 'pending').order('created_at', { ascending: false });

      let docsWithProfiles = [];
      if (docsData && docsData.length > 0) {
        const userIds = [...new Set(docsData.map((d) => d.user_id))];
        const { data: profilesData } = await supabase.from('profiles').select('id, full_name, faculty_name').in('id', userIds);
        docsWithProfiles = docsData.map((doc) => ({
          ...doc,
          profiles: profilesData?.find((p) => p.id === doc.user_id) || { full_name: 'طالب غير معروف', faculty_name: 'غير محدد' },
        }));
      }

      // 4. الجداول
      const { data: allUsersData } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      const { data: subjectsData } = await supabase.from('subjects').select('*').order('year');
      const { data: allDocsData } = await supabase.from('documents').select('*, profiles(full_name)').order('created_at', { ascending: false });
      const { data: profsData } = await supabase.from('professors').select('*, professor_styles(*)').order('name');

      setStats({
        users: usersCount || 0,
        waitlist: waitlistCount || 0,
        documents: docsWithProfiles.length || 0,
      });

      setWaitlist(waitlistData || []);
      setPendingDocs(docsWithProfiles);
      setAllUsers(allUsersData || []);
      setAllSubjects(subjectsData || []);
      setAllDocs(allDocsData || []);
      if (profsData) setProfessors(profsData);
    } catch (err) {
      setLoadError(friendlyAction('تحميل لوحة الإدارة', err));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── الطلاب ────────────────────────────────────────────────────────────────
  const updateUser = async (id, data) => {
    try {
      const parsedYear = parseInt(data.year, 10);
      const { error } = await supabase.from('profiles').update({
        role: data.role,
        year: Number.isInteger(parsedYear) ? parsedYear : null,
      }).eq('id', id);
      if (error) throw error;
      toast.success('تم تحديث بيانات الطالب');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('تحديث بيانات الطالب', err));
      return false;
    }
  };

  const deleteUser = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذا الطالب نهائياً؟'))) return false;
    try {
      // الحذف الكامل (Auth + البيانات) يجري في دالة الخادم بمفتاح الخدمة؛
      // العميل يرسل جلسته فقط ولا يملك صلاحية حذف الحساب.
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) throw new Error('سجّل الدخول من جديد.');
      const response = await fetch(apiUrl('/api/admin-delete-user'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId: id }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || 'تعذّر حذف حساب الطالب.');
      toast.success('تم حذف الطالب');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('حذف الطالب', err));
      return false;
    }
  };

  // ── المواد ────────────────────────────────────────────────────────────────
  const updateSubject = async (id, data) => {
    try {
      const { error } = await supabase.from('subjects').update({
        name: data.name,
        year: parseInt(data.year, 10),
      }).eq('id', id);
      if (error) throw error;
      toast.success('تم تحديث المادة');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('تحديث المادة', err));
      return false;
    }
  };

  const deleteSubject = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المادة؟'))) return false;
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
      toast.success('تم حذف المادة');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('حذف المادة', err));
      return false;
    }
  };

  // ── الدكاترة ──────────────────────────────────────────────────────────────
  const updateProfessor = async (id, data) => {
    try {
      const { error } = await supabase.from('professors').update({
        name: data.name,
        subject: data.subject,
      }).eq('id', id);
      if (error) throw error;
      toast.success('تم تحديث بيانات الدكتور');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('تحديث بيانات الدكتور', err));
      return false;
    }
  };

  const deleteProfessor = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذا الدكتور وأسلوبه؟'))) return false;
    try {
      const { error } = await supabase.from('professors').delete().eq('id', id);
      if (error) throw error;
      toast.success('تم حذف الدكتور');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('حذف الدكتور', err));
      return false;
    }
  };

  const addProfessor = async (values) => {
    try {
      const { error } = await supabase.from('professors').insert([values]);
      if (error) throw error;
      toast.success('تم إضافة الدكتور');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('إضافة الدكتور', err));
      return false;
    }
  };

  const addStyle = async (values) => {
    try {
      const { error } = await supabase.from('professor_styles').insert([values]);
      if (error) throw error;
      toast.success('تم حفظ أسلوب الدكتور');
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('حفظ أسلوب الدكتور', err));
      return false;
    }
  };

  // ── المراجعة والمعاينة ───────────────────────────────────────────────────
  const reviewDocument = async (id, newStatus) => {
    try {
      const { error } = await supabase.from('documents').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      setPendingDocs((prev) => prev.filter((doc) => doc.id !== id));
      setStats((prev) => ({ ...prev, documents: Math.max(0, prev.documents - 1) }));
      toast.success(`تم ${newStatus === 'approved' ? 'قبول' : 'رفض'} الملف`);
      await fetchData();
      return true;
    } catch (err) {
      toast.error(friendlyAction('تحديث حالة الملف', err));
      return false;
    }
  };

  const openPreview = async (doc) => {
    setPreviewDoc(doc);
    setLoadingPreview(true);
    setPreviewText('');
    try {
      const { data, error } = await supabase
        .from('document_chunks')
        .select('content')
        .eq('document_id', doc.id)
        .order('chunk_index', { ascending: true })
        .limit(500);
      if (error) throw error;
      const text = (data || []).map((c) => c.content).join('\n\n');
      setPreviewText(text || 'لا يوجد نص متاح.');
    } catch (err) {
      setPreviewText(friendlyAction('جلب نص الملف', err));
    } finally {
      setLoadingPreview(false);
    }
  };

  const closePreview = () => setPreviewDoc(null);

  return {
    stats,
    waitlist,
    pendingDocs,
    loading,
    loaded,
    loadError,
    allUsers,
    allSubjects,
    allDocs,
    professors,
    previewDoc,
    previewText,
    loadingPreview,
    reload: fetchData,
    updateUser,
    deleteUser,
    updateSubject,
    deleteSubject,
    updateProfessor,
    deleteProfessor,
    addProfessor,
    addStyle,
    reviewDocument,
    openPreview,
    closePreview,
  };
}
