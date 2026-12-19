import React, { useState } from 'react';
import { X } from 'lucide-react';
import Button from '../../components/ui/Button';
import useDialogA11y from '../../hooks/useDialogA11y';

/** Modal — نافذة منبثقة موحّدة بفخ تركيز وإغلاق بـEscape. */
export function Modal({ title, onClose, children }) {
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
          <h2 id="admin-modal-title" className="text-sm font-bold text-content">{title}</h2>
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

/** غلاف موحّد لنماذج التعديل: يمنع الإرسال المزدوج ويغلق عند النجاح فقط. */
function EditModal({ title, onClose, onSave, children }) {
  const [saving, setSaving] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const ok = await onSave();
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {typeof children === 'function' ? children({ saving }) : children}
        <div className="flex gap-2 pt-1">
          <Button type="submit" variant="primary" size="sm" className="flex-1" loading={saving} disabled={saving}>حفظ</Button>
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="flex-1">إلغاء</Button>
        </div>
      </form>
    </Modal>
  );
}

export function EditUserModal({ user, onClose, onSave }) {
  const [role, setRole] = useState(user.role || 'student');
  const [year, setYear] = useState(user.year || '');
  return (
    <EditModal
      title={`تعديل الطالب: ${user.full_name || ''}`}
      onClose={onClose}
      onSave={() => onSave({ role, year })}
    >
      <div>
        <label htmlFor="admin-edit-role" className="mb-1 block text-xs font-semibold text-content-muted">الصلاحية</label>
        <select
          id="admin-edit-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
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
          value={year}
          onChange={(e) => setYear(e.target.value)}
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
    </EditModal>
  );
}

export function EditSubjectModal({ subject, onClose, onSave }) {
  const [name, setName] = useState(subject.name || '');
  const [year, setYear] = useState(subject.year || '');
  return (
    <EditModal title="تعديل المادة" onClose={onClose} onSave={() => onSave({ name, year })}>
      <div>
        <label htmlFor="admin-edit-subject-name" className="mb-1 block text-xs font-semibold text-content-muted">اسم المادة</label>
        <input
          id="admin-edit-subject-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="form-control"
          required
        />
      </div>
      <div>
        <label htmlFor="admin-edit-subject-year" className="mb-1 block text-xs font-semibold text-content-muted">السنة</label>
        <input
          id="admin-edit-subject-year"
          type="number"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="form-control"
          required
        />
      </div>
    </EditModal>
  );
}

export function EditProfessorModal({ professor, onClose, onSave }) {
  const [name, setName] = useState(professor.name || '');
  const [subject, setSubject] = useState(professor.subject || '');
  return (
    <EditModal title="تعديل الدكتور" onClose={onClose} onSave={() => onSave({ name, subject })}>
      <div>
        <label htmlFor="admin-edit-prof-name" className="mb-1 block text-xs font-semibold text-content-muted">اسم الدكتور</label>
        <input
          id="admin-edit-prof-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="form-control"
          required
        />
      </div>
      <div>
        <label htmlFor="admin-edit-prof-subject" className="mb-1 block text-xs font-semibold text-content-muted">المادة</label>
        <input
          id="admin-edit-prof-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="form-control"
          required
        />
      </div>
    </EditModal>
  );
}

export function PreviewModal({ doc, text, loading, onClose, onReview }) {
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
          <h2 id="admin-preview-title" className="text-sm font-bold text-content">معاينة: {doc.filename}</h2>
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
