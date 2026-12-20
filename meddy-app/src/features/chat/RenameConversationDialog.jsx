import React from 'react';
import Button from '../../components/ui/Button';
import useDialogA11y from '../../hooks/useDialogA11y';

/** حوار إعادة تسمية المحادثة: نموذج حقيقي، فخ تركيز موحّد، وإغلاق بـ Escape. */
export default function RenameConversationDialog({
  renameValue, onChange, onClose, onSubmit,
}) {
  const dialogRef = useDialogA11y(true, onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-dialog-title"
        className="w-full max-w-sm rounded-2xl border border-border bg-surface-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="rename-dialog-title" className="text-base font-bold text-content">
          تعديل عنوان المحادثة
        </h2>
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="rename-conversation-input" className="mb-1 block text-xs font-semibold text-content-muted">
              العنوان
            </label>
            <input
              id="rename-conversation-input"
              value={renameValue}
              onChange={onChange}
              maxLength={80}
              autoComplete="off"
              className="form-control"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>إلغاء</Button>
            <Button type="submit" variant="primary" size="sm">حفظ</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
