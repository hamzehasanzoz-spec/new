import React, { useState } from 'react';
import {
  LayoutGrid, Users, BarChart3, BookOpen, FolderOpen, FileText,
  GraduationCap, ShieldAlert, Inbox, RefreshCw, Filter,
} from 'lucide-react';
import { Page, PageHeader } from './ui/Page';
import Button from './ui/Button';
import { SkeletonList } from './ui/Skeleton';
import CoverageDashboard from '../features/admin/CoverageDashboard';
import FilesLibrary from '../features/admin/FilesLibrary';
import useAdminData from '../features/admin/useAdminData';
import AdminOverview from '../features/admin/AdminOverview';
import AdminFunnel from '../features/admin/AdminFunnel';
import AdminStudents from '../features/admin/AdminStudents';
import AdminSubjects from '../features/admin/AdminSubjects';
import AdminFiles from '../features/admin/AdminFiles';
import AdminProfessors from '../features/admin/AdminProfessors';
import AdminReview from '../features/admin/AdminReview';
import {
  EditUserModal, EditSubjectModal, EditProfessorModal, PreviewModal,
} from '../features/admin/AdminModals';

const TABS = [
  { id: 'overview', label: 'النظرة العامة', icon: LayoutGrid },
  { id: 'funnel', label: 'القمع', icon: Filter },
  { id: 'coverage', label: 'التغطية', icon: BarChart3 },
  { id: 'students', label: 'الطلاب', icon: Users },
  { id: 'subjects', label: 'المواد', icon: BookOpen },
  { id: 'library', label: 'المكتبة', icon: FolderOpen },
  { id: 'files', label: 'كل الملفات', icon: FileText },
  { id: 'professors', label: 'الدكاترة', icon: GraduationCap },
  { id: 'review', label: 'طلبات التدقيق', icon: Inbox },
];

/**
 * لوحة الإدارة — منسّق رفيع: تبويبات بصلات ARIA كاملة، وكل قسم في وحدته.
 * الجلب والعمليات في useAdminData؛ النوافذ المنبثقة في AdminModals.
 */
export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedFacultyTab, setSelectedFacultyTab] = useState('medicine');
  const [editingUser, setEditingUser] = useState(null);
  const [editingSubject, setEditingSubject] = useState(null);
  const [editingProfessor, setEditingProfessor] = useState(null);
  const admin = useAdminData();

  const onTabKeyDown = (event, index) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next = index;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else {
      const dir = event.key === 'ArrowRight' ? 1 : -1;
      next = (index + dir + TABS.length) % TABS.length;
    }
    const nextId = TABS[next].id;
    setActiveTab(nextId);
    document.getElementById(`admin-tab-${nextId}`)?.focus();
  };

  if (admin.loading && !admin.loaded) {
    return (
      <Page width="wide">
        <SkeletonList count={4} />
      </Page>
    );
  }

  const retryBlock = (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
    >
      <span>{admin.loadError}</span>
      <Button variant="outline" size="sm" onClick={admin.reload}>
        <RefreshCw size={13} /> إعادة المحاولة
      </Button>
    </div>
  );

  return (
    <Page width="wide">
      <PageHeader
        icon={ShieldAlert}
        eyebrow="الإدارة"
        title="لوحة الإدارة"
        description="إدارة الطلاب والمواد والمكتبة وقمع المنتج وطلبات التدقيق."
      />

      <span role="status" aria-live="polite" className="sr-only">
        {admin.loading && admin.loaded ? 'جارٍ تحديث البيانات...' : ''}
      </span>

      {admin.loadError && (
        <div className="mb-4">{retryBlock}</div>
      )}

      {/* التبويبات الرئيسية */}
      <div className="-mx-1 overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="أقسام لوحة الإدارة"
          className="flex min-w-max items-center gap-1 rounded-xl border border-border bg-surface-card p-1"
        >
          {TABS.map((tab, index) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`admin-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`admin-panel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                  active
                    ? 'bg-brand/10 text-brand'
                    : 'text-content-muted hover:bg-surface-soft hover:text-content'
                }`}
              >
                <Icon size={15} />
                {tab.label}
                {tab.id === 'review' && admin.pendingDocs.length > 0 && (
                  <span className="nums rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {admin.pendingDocs.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`admin-panel-${activeTab}`}
        aria-labelledby={`admin-tab-${activeTab}`}
      >
        {activeTab === 'overview' && (
          <AdminOverview stats={admin.stats} waitlist={admin.waitlist} />
        )}

        {activeTab === 'funnel' && <AdminFunnel />}

        {activeTab === 'coverage' && <CoverageDashboard />}

        {activeTab === 'students' && (
          <AdminStudents
            users={admin.allUsers}
            onEdit={setEditingUser}
            onDelete={admin.deleteUser}
          />
        )}

        {activeTab === 'subjects' && (
          <AdminSubjects
            subjects={admin.allSubjects}
            facultyTab={selectedFacultyTab}
            onFacultyChange={setSelectedFacultyTab}
            onEdit={setEditingSubject}
            onDelete={admin.deleteSubject}
          />
        )}

        {activeTab === 'library' && <FilesLibrary adminMode />}

        {activeTab === 'files' && (
          <AdminFiles docs={admin.allDocs} onPreview={admin.openPreview} />
        )}

        {activeTab === 'professors' && (
          <AdminProfessors
            professors={admin.professors}
            subjects={admin.allSubjects}
            onAddProfessor={admin.addProfessor}
            onAddStyle={admin.addStyle}
            onEdit={setEditingProfessor}
            onDelete={admin.deleteProfessor}
          />
        )}

        {activeTab === 'review' && (
          <AdminReview
            pendingDocs={admin.pendingDocs}
            onPreview={admin.openPreview}
            onReview={admin.reviewDocument}
          />
        )}
      </div>

      {/* نوافذ التعديل والمعاينة */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={(data) => admin.updateUser(editingUser.id, data)}
        />
      )}

      {editingSubject && (
        <EditSubjectModal
          subject={editingSubject}
          onClose={() => setEditingSubject(null)}
          onSave={(data) => admin.updateSubject(editingSubject.id, data)}
        />
      )}

      {editingProfessor && (
        <EditProfessorModal
          professor={editingProfessor}
          onClose={() => setEditingProfessor(null)}
          onSave={(data) => admin.updateProfessor(editingProfessor.id, data)}
        />
      )}

      {admin.previewDoc && (
        <PreviewModal
          doc={admin.previewDoc}
          text={admin.previewText}
          loading={admin.loadingPreview}
          onClose={admin.closePreview}
          onReview={async (verdict) => {
            await admin.reviewDocument(admin.previewDoc.id, verdict);
            admin.closePreview();
          }}
        />
      )}
    </Page>
  );
}
