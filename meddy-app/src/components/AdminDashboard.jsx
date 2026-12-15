import React, { useState, useEffect } from 'react';
import {
  LayoutGrid, Users, BarChart3, BookOpen, FolderOpen, FileText,
  GraduationCap, ShieldAlert, Inbox, Clock, Trash2, Pencil, ExternalLink, X, PartyPopper,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge,
} from './ui/Page';
import Button from './ui/Button';
import { SkeletonList } from './ui/Skeleton';
import { supabase } from '../lib/supabase';
import CoverageDashboard from '../features/admin/CoverageDashboard';
import FilesLibrary from '../features/admin/FilesLibrary';
import ReviewQueue from '../features/admin/ReviewQueue';
import useDialogA11y from '../hooks/useDialogA11y';
import { toast, confirmDialog } from '../lib/toast';
import { friendlyAction } from '../lib/friendlyError';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview'); 
  
  // الحالات الأساسية
  const [stats, setStats] = useState({ users: 0, waitlist: 0, documents: 0 });
  const [waitlist, setWaitlist] = useState([]);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  // حالات الجداول
  const [allUsers, setAllUsers] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [allDocs, setAllDocs] = useState([]);
  const [professors, setProfessors] = useState([]);

  // حالة تبويب المواد
  const [selectedFacultyTab, setSelectedFacultyTab] = useState('medicine');

  // حالات المعاينة
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);

  // حالات الإضافة
  const [newProf, setNewProf] = useState({ name: '', faculty_slug: 'medicine', subject: '' });
  const [newStyle, setNewStyle] = useState({ professor_id: '', explanation_style: '', question_style: '', focus_areas: '' });

  // ⭐ حالات التعديل (Modals) الجديدة ⭐
  const [editingUser, setEditingUser] = useState(null);
  const [editingSubject, setEditingSubject] = useState(null);
  const [editingProfessor, setEditingProfessor] = useState(null);
  const [editFormData, setEditFormData] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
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
        const userIds = [...new Set(docsData.map(d => d.user_id))];
        const { data: profilesData } = await supabase.from('profiles').select('id, full_name, faculty_name').in('id', userIds);
        docsWithProfiles = docsData.map(doc => ({
          ...doc,
          profiles: profilesData?.find(p => p.id === doc.user_id) || { full_name: 'طالب غير معروف', faculty_name: 'غير محدد' }
        }));
      }

      // 4. الجداول الجديدة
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
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // ═══════════════════════════════════════
  // دوال التعديل والحذف (الجديدة)
  // ═══════════════════════════════════════

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('profiles').update({ 
        role: editFormData.role, 
        year: editFormData.year 
      }).eq('id', editingUser.id);
      if (error) throw error;
      toast.success('تم تحديث بيانات الطالب');
      setEditingUser(null);
      fetchData();
    } catch (err) { toast.error(friendlyAction('تحديث بيانات الطالب', err)); }
  };

  const handleDeleteUser = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذا الطالب نهائياً؟'))) return;
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      toast.success('تم حذف الطالب');
      fetchData();
    } catch (err) { toast.error(friendlyAction('حذف الطالب', err)); }
  };

  const handleUpdateSubject = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('subjects').update({ 
        name: editFormData.name, 
        year: parseInt(editFormData.year) 
      }).eq('id', editingSubject.id);
      if (error) throw error;
      toast.success('تم تحديث المادة');
      setEditingSubject(null);
      fetchData();
    } catch (err) { toast.error(friendlyAction('تحديث المادة', err)); }
  };

  const handleDeleteSubject = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المادة؟'))) return;
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
      toast.success('تم حذف المادة');
      fetchData();
    } catch (err) { toast.error(friendlyAction('حذف المادة', err)); }
  };

  const handleUpdateProfessor = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('professors').update({ 
        name: editFormData.name, 
        subject: editFormData.subject 
      }).eq('id', editingProfessor.id);
      if (error) throw error;
      toast.success('تم تحديث بيانات الدكتور');
      setEditingProfessor(null);
      fetchData();
    } catch (err) { toast.error(friendlyAction('تحديث بيانات الدكتور', err)); }
  };

  const handleDeleteProfessor = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذا الدكتور وأسلوبه؟'))) return;
    try {
      const { error } = await supabase.from('professors').delete().eq('id', id);
      if (error) throw error;
      toast.success('تم حذف الدكتور');
      fetchData();
    } catch (err) { toast.error(friendlyAction('حذف الدكتور', err)); }
  };

  // ═══════════════════════════════════════
  // الدوال القديمة (المراجعة والإضافة)
  // ═══════════════════════════════════════

  const handleReview = async (id, newStatus) => {
    try {
      const { error } = await supabase.from('documents').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      setPendingDocs(prev => prev.filter(doc => doc.id !== id));
      setStats(prev => ({ ...prev, documents: Math.max(0, prev.documents - 1) }));
      toast.success(`تم ${newStatus === 'approved' ? 'قبول' : 'رفض'} الملف`);
      fetchData(); 
    } catch (err) {
      toast.error(friendlyAction('تحديث حالة الملف', err));
    }
  };

  const handlePreview = async (doc) => {
    setPreviewDoc(doc);
    setLoadingPreview(true);
    setPreviewText('');
    try {
      const { data, error } = await supabase.from('document_chunks').select('content').eq('document_id', doc.id).order('chunk_index', { ascending: true }).limit(500); 
      if (error) throw error;
      setPreviewText(data.map(c => c.content).join('\n\n') || 'لا يوجد نص متاح.');
    } catch (err) {
      setPreviewText(friendlyAction('جلب نص الملف', err));
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleAddProfessor = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('professors').insert([newProf]);
      if (error) throw error;
      toast.success('تم إضافة الدكتور'); setNewProf({ name: '', faculty_slug: 'medicine', subject: '' }); fetchData();
    } catch (err) { toast.error(friendlyAction('إضافة الدكتور', err)); }
  };

  const handleAddStyle = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('professor_styles').insert([newStyle]);
      if (error) throw error;
      toast.success('تم حفظ أسلوب الدكتور'); setNewStyle({ professor_id: '', explanation_style: '', question_style: '', focus_areas: '' }); fetchData();
    } catch (err) { toast.error(friendlyAction('حفظ أسلوب الدكتور', err)); }
  };

  if (loading) {
    return (
      <Page>
        <SkeletonList count={4} />
      </Page>
    );
  }

  const tabs = [
    { id: 'overview', label: 'النظرة العامة', icon: LayoutGrid },
    { id: 'coverage', label: 'التغطية', icon: BarChart3 },
    { id: 'students', label: 'الطلاب', icon: Users },
    { id: 'subjects', label: 'المواد', icon: BookOpen },
    { id: 'library', label: 'المكتبة', icon: FolderOpen },
    { id: 'files', label: 'كل الملفات', icon: FileText },
    { id: 'professors', label: 'الدكاترة', icon: GraduationCap },
    { id: 'review', label: 'طلبات التدقيق', icon: Inbox },
  ];

  return (
    <Page width="wide">
      <PageHeader
        icon={ShieldAlert}
        eyebrow="الإدارة"
        title="لوحة الإدارة"
        description="إدارة الطلاب والمواد والمكتبة وطلبات التدقيق."
      />

      {/* التبويبات الرئيسية */}
      <div className="-mx-1 overflow-x-auto pb-1">
        <div className="flex min-w-max items-center gap-1 rounded-xl border border-border bg-surface-card p-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-brand/10 text-brand'
                    : 'text-content-muted hover:bg-surface-soft hover:text-content'
                }`}
              >
                <Icon size={15} />
                {tab.label}
                {tab.id === 'review' && pendingDocs.length > 0 && (
                  <span className="nums rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {pendingDocs.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. نظرة عامة */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Panel className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-content-muted">طالب مسجل</span>
                <Users size={16} className="text-brand" />
              </div>
              <div className="nums mt-2 text-3xl font-bold text-content">{stats.users}</div>
            </Panel>
            <Panel className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-content-muted">في قائمة الانتظار</span>
                <Clock size={16} className="text-warn" />
              </div>
              <div className="nums mt-2 text-3xl font-bold text-warn">{stats.waitlist}</div>
            </Panel>
            <Panel className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-content-muted">ملف ينتظر التدقيق</span>
                <FileText size={16} className="text-danger" />
              </div>
              <div className="nums mt-2 text-3xl font-bold text-danger">{stats.documents}</div>
            </Panel>
          </div>

          <section className="space-y-3">
            <SectionHeader
              icon={Clock}
              title={`قائمة الانتظار (${waitlist.length})`}
              description="أحدث المسجلين في النسخة التجريبية."
            />
            {waitlist.length === 0 ? (
              <Panel className="p-8 text-center text-sm text-content-muted">لا يوجد أحد في قائمة الانتظار.</Panel>
            ) : (
              <Panel className="divide-y divide-border overflow-hidden">
                {waitlist.slice(0, 8).map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-content">{w.name || w.full_name || 'بدون اسم'}</div>
                      <div className="mt-0.5 truncate text-[11px] text-content-subtle" dir="ltr">{w.email}</div>
                    </div>
                    <span className="shrink-0 text-[11px] text-content-subtle">
                      {w.created_at ? new Date(w.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) : ''}
                    </span>
                  </div>
                ))}
              </Panel>
            )}
          </section>
        </div>
      )}

      {/* 2. التغطية */}
      {activeTab === 'coverage' && <CoverageDashboard />}

      {/* 3. الطلاب */}
      {activeTab === 'students' && (
        <section className="space-y-3">
          <SectionHeader
            icon={Users}
            title={`الطلاب (${allUsers.length})`}
            description="تعديل الصلاحيات والسنة الدراسية لكل طالب."
          />
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-border bg-surface-soft/60 text-[11px] uppercase tracking-wide text-content-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">الاسم</th>
                    <th className="px-4 py-2.5 font-semibold">الإيميل</th>
                    <th className="px-4 py-2.5 font-semibold">الكلية</th>
                    <th className="px-4 py-2.5 font-semibold">السنة</th>
                    <th className="px-4 py-2.5 font-semibold">الصلاحية</th>
                    <th className="px-4 py-2.5 font-semibold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {allUsers.map((u) => (
                    <tr key={u.id} className="transition-colors hover:bg-surface-soft/50">
                      <td className="px-4 py-3 font-medium text-content">{u.full_name || 'غير مكتمل'}</td>
                      <td className="px-4 py-3 text-xs text-content-muted" dir="ltr">{u.email}</td>
                      <td className="px-4 py-3 text-xs text-content-muted">{u.faculty_name || 'غير محدد'}</td>
                      <td className="px-4 py-3 text-xs text-content-muted">السنة {u.year || '-'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={u.role === 'admin' ? 'brand' : 'neutral'}>{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => { setEditingUser(u); setEditFormData({ role: u.role, year: u.year || '' }); }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                          >
                            <Pencil size={12} /> تعديل
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                          >
                            <Trash2 size={12} /> حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {allUsers.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-10 text-center text-sm text-content-muted">لا يوجد طلاب مسجلون بعد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </section>
      )}

      {/* 3. المواد */}
      {activeTab === 'subjects' && (
        <section className="space-y-4">
          <SectionHeader
            icon={BookOpen}
            title={`المواد (${allSubjects.filter((s) => s.faculty_slug === selectedFacultyTab).length})`}
            description="مواد الكلية المختارة حسب السنة الدراسية."
          />

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface-card p-1">
            {[
              { id: 'medicine', label: 'الطب البشري' },
              { id: 'dentistry', label: 'طب الأسنان' },
              { id: 'pharmacy', label: 'الصيدلة' },
              { id: 'step', label: 'مسار STEP' },
            ].map((fac) => (
              <button
                key={fac.id}
                type="button"
                onClick={() => setSelectedFacultyTab(fac.id)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  selectedFacultyTab === fac.id
                    ? 'bg-brand/10 text-brand'
                    : 'text-content-muted hover:bg-surface-soft hover:text-content'
                }`}
              >
                {fac.label}
              </button>
            ))}
          </div>

          <a
            href="/curriculum-template.html"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-card p-4 transition-colors hover:border-brand/30"
          >
            <span className="text-sm text-content-muted">
              قالب المنهاج: ابنِ مواد الكليات والسنوات ثم صدّرها JSON لرفعها إلى النظام.
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand">
              فتح القالب <ExternalLink size={13} />
            </span>
          </a>

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-border bg-surface-soft/60 text-[11px] uppercase tracking-wide text-content-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">اسم المادة</th>
                    <th className="px-4 py-2.5 font-semibold">السنة الدراسية</th>
                    <th className="px-4 py-2.5 font-semibold">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {allSubjects
                    .filter((s) => s.faculty_slug === selectedFacultyTab)
                    .map((s) => (
                      <tr key={s.id} className="transition-colors hover:bg-surface-soft/50">
                        <td className="px-4 py-3 font-medium text-content">{s.name}</td>
                        <td className="px-4 py-3 text-xs text-content-muted">السنة {s.year}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => { setEditingSubject(s); setEditFormData({ name: s.name, year: s.year }); }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                            >
                              <Pencil size={12} /> تعديل
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubject(s.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                            >
                              <Trash2 size={12} /> حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {allSubjects.filter((s) => s.faculty_slug === selectedFacultyTab).length === 0 && (
                    <tr>
                      <td colSpan="3" className="px-4 py-10 text-center text-sm text-content-muted">لا توجد مواد مضافة لهذه الكلية بعد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </section>
      )}

      {/* 5. المكتبة */}
      {activeTab === 'library' && <FilesLibrary adminMode />}

      {/* 6. كل الملفات */}
      {activeTab === 'files' && (
        <section className="space-y-3">
          <SectionHeader
            icon={FileText}
            title={`كل الملفات (${allDocs.length})`}
            description="الملفات المرفوعة من الطلاب وحالة مراجعتها."
          />
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-border bg-surface-soft/60 text-[11px] uppercase tracking-wide text-content-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">اسم الملف</th>
                    <th className="px-4 py-2.5 font-semibold">الطالب</th>
                    <th className="px-4 py-2.5 font-semibold">الحالة</th>
                    <th className="px-4 py-2.5 font-semibold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {allDocs.map((d) => (
                    <tr key={d.id} className="transition-colors hover:bg-surface-soft/50">
                      <td className="px-4 py-3 font-medium text-content">{d.filename}</td>
                      <td className="px-4 py-3 text-xs text-content-muted">{d.profiles?.full_name || 'غير معروف'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={d.status === 'approved' ? 'success' : d.status === 'rejected' ? 'danger' : 'warn'}>
                          {d.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handlePreview(d)}
                          className="text-xs font-semibold text-brand hover:underline"
                        >
                          معاينة
                        </button>
                      </td>
                    </tr>
                  ))}
                  {allDocs.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-4 py-10 text-center text-sm text-content-muted">لا توجد ملفات مرفوعة بعد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </section>
      )}

      {/* 5. الدكاترة */}
      {activeTab === 'professors' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel className="p-5">
            <SectionHeader icon={GraduationCap} title="إضافة دكتور جديد" />
            <form onSubmit={handleAddProfessor} className="mt-4 space-y-3">
              <input
                required
                placeholder="اسم الدكتور"
                aria-label="اسم الدكتور"
                value={newProf.name}
                onChange={(e) => setNewProf({ ...newProf, name: e.target.value })}
                className="form-control"
              />
              <select
                aria-label="الكلية"
                value={newProf.faculty_slug}
                onChange={(e) => setNewProf({ ...newProf, faculty_slug: e.target.value })}
                className="form-control"
              >
                <option value="medicine">الطب البشري</option>
                <option value="dentistry">طب الأسنان</option>
                <option value="pharmacy">الصيدلة</option>
              </select>
              <select
                required
                aria-label="المادة"
                value={newProf.subject}
                onChange={(e) => setNewProf({ ...newProf, subject: e.target.value })}
                className="form-control"
              >
                <option value="">اختر المادة...</option>
                {allSubjects
                  .filter((s) => s.faculty_slug === newProf.faculty_slug)
                  .map((s) => (
                    <option key={s.id} value={s.name}>{s.name} (السنة {s.year})</option>
                  ))}
              </select>
              <Button type="submit" variant="primary" size="sm" className="w-full">
                إضافة
              </Button>
            </form>
          </Panel>

          <Panel className="p-5">
            <SectionHeader icon={GraduationCap} title="إضافة أسلوب دكتور" />
            <form onSubmit={handleAddStyle} className="mt-4 space-y-3">
              <select
                required
                aria-label="الدكتور"
                value={newStyle.professor_id}
                onChange={(e) => setNewStyle({ ...newStyle, professor_id: e.target.value })}
                className="form-control"
              >
                <option value="">اختر الدكتور...</option>
                {professors.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} - {p.subject}</option>
                ))}
              </select>
              <textarea
                placeholder="طريقة الشرح"
                aria-label="طريقة الشرح"
                value={newStyle.explanation_style}
                onChange={(e) => setNewStyle({ ...newStyle, explanation_style: e.target.value })}
                className="form-control resize-y"
                rows="2"
              />
              <textarea
                placeholder="نمط الأسئلة"
                aria-label="نمط الأسئلة"
                value={newStyle.question_style}
                onChange={(e) => setNewStyle({ ...newStyle, question_style: e.target.value })}
                className="form-control resize-y"
                rows="2"
              />
              <textarea
                placeholder="نقاط التركيز"
                aria-label="نقاط التركيز"
                value={newStyle.focus_areas}
                onChange={(e) => setNewStyle({ ...newStyle, focus_areas: e.target.value })}
                className="form-control resize-y"
                rows="2"
              />
              <Button type="submit" variant="primary" size="sm" className="w-full">
                حفظ
              </Button>
            </form>
          </Panel>

          <div className="lg:col-span-2">
            <SectionHeader icon={GraduationCap} title={`قائمة الدكاترة (${professors.length})`} />
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              {professors.map((p) => (
                <Panel key={p.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-content">{p.name}</div>
                    <div className="mt-0.5 truncate text-[11px] text-content-subtle">{p.subject} · {p.faculty_slug}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setEditingProfessor(p); setEditFormData({ name: p.name, subject: p.subject }); }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <Pencil size={12} /> تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProfessor(p.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                    >
                      <Trash2 size={12} /> حذف
                    </button>
                  </div>
                </Panel>
              ))}
              {professors.length === 0 && (
                <Panel className="p-8 text-center text-sm text-content-muted md:col-span-2">لا يوجد دكاترة مضافون بعد.</Panel>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. طلبات التدقيق */}
      {activeTab === 'review' && (
        <div className="space-y-6">
          <ReviewQueue />

          <section className="space-y-3">
            <SectionHeader
              icon={Inbox}
              title={`ملفات الطلاب المرفوعة (${pendingDocs.length})`}
              description="راجع الملفات واقبلها أو ارفضها."
            />
            {pendingDocs.length === 0 ? (
              <Panel className="p-10 text-center">
                <div className="flex justify-center text-brand"><PartyPopper size={30} /></div>
                <p className="mt-2 text-sm text-content-muted">لا توجد ملفات للتدقيق</p>
              </Panel>
            ) : (
              <div className="space-y-2">
                {pendingDocs.map((doc) => (
                  <Panel key={doc.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-content">{doc.filename}</div>
                        <div className="mt-0.5 text-[11px] text-content-subtle">رفعه: {doc.profiles?.full_name || 'غير معروف'}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handlePreview(doc)}>
                        معاينة
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => handleReview(doc.id, 'approved')}>
                        قبول
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleReview(doc.id, 'rejected')}>
                        رفض
                      </Button>
                    </div>
                  </Panel>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════ */}
      {/* نوافذ التعديل المنبثقة (Modals) */}
      {/* ═══════════════════════════════════════ */}

      {/* نافذة تعديل الطالب */}
      {editingUser && (
        <Modal title={`تعديل الطالب: ${editingUser.full_name || ''}`} onClose={() => setEditingUser(null)}>
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <div>
              <label htmlFor="admin-edit-role" className="mb-1 block text-xs font-semibold text-content-muted">الصلاحية</label>
              <select
                id="admin-edit-role"
                value={editFormData.role}
                onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}
                className="form-control"
              >
                <option value="student">طالب (Student)</option>
                <option value="admin">أدمن (Admin)</option>
              </select>
            </div>
            <div>
              <label htmlFor="admin-edit-year" className="mb-1 block text-xs font-semibold text-content-muted">السنة الدراسية (لنقله للسنة التالية)</label>
              <select
                id="admin-edit-year"
                value={editFormData.year || ''}
                onChange={(e) => setEditFormData({ ...editFormData, year: e.target.value })}
                className="form-control"
              >
                <option value="">غير محدد</option>
                <option value="1">السنة الأولى</option>
                <option value="2">السنة الثانية</option>
                <option value="3">السنة الثالثة</option>
                <option value="4">السنة الرابعة</option>
                <option value="5">السنة الخامسة</option>
                <option value="6">السنة السادسة</option>
              </select>
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" variant="primary" size="sm" className="flex-1">حفظ</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingUser(null)} className="flex-1">إلغاء</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* نافذة تعديل المادة */}
      {editingSubject && (
        <Modal title="تعديل المادة" onClose={() => setEditingSubject(null)}>
          <form onSubmit={handleUpdateSubject} className="space-y-4">
            <div>
              <label htmlFor="admin-edit-subject-name" className="mb-1 block text-xs font-semibold text-content-muted">اسم المادة</label>
              <input
                id="admin-edit-subject-name"
                type="text"
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                className="form-control"
                required
              />
            </div>
            <div>
              <label htmlFor="admin-edit-subject-year" className="mb-1 block text-xs font-semibold text-content-muted">السنة</label>
              <input
                id="admin-edit-subject-year"
                type="number"
                value={editFormData.year}
                onChange={(e) => setEditFormData({ ...editFormData, year: e.target.value })}
                className="form-control"
                required
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" variant="primary" size="sm" className="flex-1">حفظ</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingSubject(null)} className="flex-1">إلغاء</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* نافذة تعديل الدكتور */}
      {editingProfessor && (
        <Modal title="تعديل الدكتور" onClose={() => setEditingProfessor(null)}>
          <form onSubmit={handleUpdateProfessor} className="space-y-4">
            <div>
              <label htmlFor="admin-edit-prof-name" className="mb-1 block text-xs font-semibold text-content-muted">اسم الدكتور</label>
              <input
                id="admin-edit-prof-name"
                type="text"
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                className="form-control"
                required
              />
            </div>
            <div>
              <label htmlFor="admin-edit-prof-subject" className="mb-1 block text-xs font-semibold text-content-muted">المادة</label>
              <input
                id="admin-edit-prof-subject"
                type="text"
                value={editFormData.subject}
                onChange={(e) => setEditFormData({ ...editFormData, subject: e.target.value })}
                className="form-control"
                required
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" variant="primary" size="sm" className="flex-1">حفظ</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingProfessor(null)} className="flex-1">إلغاء</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* نافذة المعاينة */}
      {previewDoc && (
        <PreviewModal
          doc={previewDoc}
          text={previewText}
          loading={loadingPreview}
          onClose={() => setPreviewDoc(null)}
          onReview={(verdict) => { handleReview(previewDoc.id, verdict); setPreviewDoc(null); }}
        />
      )}

    </Page>
  );
}

function PreviewModal({ doc, text, loading, onClose, onReview }) {
  const dialogRef = useDialogA11y(true, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-preview-title"
        className="flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-surface-card"
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <h3 id="admin-preview-title" className="text-sm font-bold text-content">معاينة: {doc.filename}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-md p-1 text-content-muted transition-colors hover:bg-surface-soft hover:text-content"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto whitespace-pre-wrap p-6 text-sm leading-relaxed text-content">
          {loading ? <span role="status">جارٍ تحميل المعاينة...</span> : text}
        </div>
        <div className="flex justify-end gap-2 border-t border-border p-4">
          <Button variant="primary" size="sm" onClick={() => onReview('approved')}>قبول</Button>
          <Button variant="outline" size="sm" onClick={() => onReview('rejected')}>رفض</Button>
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }) {
  const dialogRef = useDialogA11y(true, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className="w-full max-w-sm rounded-xl border border-border bg-surface-card p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 id="admin-modal-title" className="text-sm font-bold text-content">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-md p-1 text-content-muted transition-colors hover:bg-surface-soft hover:text-content"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}