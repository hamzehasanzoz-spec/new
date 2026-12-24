import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import Button from '../../components/ui/Button';
import useDialogA11y from '../../hooks/useDialogA11y';
import { MAX_REPORT_NOTE } from '../../lib/reportModel';

/** حوار الإبلاغ عن إجابة المدرّب: معاينة مختصرة، ملاحظة اختيارية، وفخ تركيز موحّد. */
export default function ReportAnswerDialog({ question, answer, onClose, onSubmit }) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const requestClose = () => { if (!submitting) onClose(); };
  const dialogRef = useDialogA11y(true, requestClose);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    const result = await onSubmit(note);
    setSubmitting(false);
    if (result === true) onClose();
    else setError(typeof result === 'string' ? result : 'تعذّر إرسال البلاغ — أعد المحاولة بعد لحظات.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={requestClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-answer-title"
        aria-describedby="report-answer-desc"
        className="w-full max-w-md rounded-2xl border border-border bg-surface-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger" aria-hidden="true">
            <Flag size={16} />
          </span>
          <h2 id="report-answer-title" className="text-base font-bold text-content">
            الإبلاغ عن خطأ في الإجابة
          </h2>
        </div>
        <p id="report-answer-desc" className="mt-2 text-xs leading-relaxed text-content-muted">
          نراجع البلاغات دورياً لتحسين دقة المدرّب. يُرسل مقتطف السؤال والإجابة مع ملاحظتك.
        </p>

        <div className="mt-3 space-y-1 rounded-lg border border-border bg-surface-soft/60 p-3 text-xs leading-relaxed text-content-muted">
          {question ? (
            <p dir="auto" className="line-clamp-2">
              <span className="font-semibold text-content">السؤال: </span>{question}
            </p>
          ) : null}
          <p dir="auto" className="line-clamp-3">
            <span className="font-semibold text-content">الإجابة: </span>{answer}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="report-answer-note" className="mb-1 block text-xs font-semibold text-content-muted">
              ملاحظتك (اختياري)
            </label>
            <textarea
              id="report-answer-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={MAX_REPORT_NOTE}
              placeholder="ماذا كان خطأ في الإجابة؟"
              className="form-control"
            />
          </div>
          {error && <p role="alert" className="text-xs font-semibold text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={requestClose} disabled={submitting}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              إرسال البلاغ
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
