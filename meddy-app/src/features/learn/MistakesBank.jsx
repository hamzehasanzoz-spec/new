import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Bookmark, BookOpen } from 'lucide-react';
import { getMistakes, removeMistake, clearMistakes } from './progress';
import { toast, confirmDialog } from '../../lib/toast';
import useDialogA11y from '../../hooks/useDialogA11y';

export default function MistakesBank({ onClose }) {
  const [items, setItems] = useState(() => getMistakes());
  const dialogRef = useDialogA11y(true, onClose);

  const remove = (id) => {
    removeMistake(id);
    setItems(getMistakes());
  };

  const clearAll = async () => {
    const ok = await confirmDialog('سيتم حذف كل أسئلة بنك الأخطاء. متابعة؟');
    if (!ok) return;
    clearMistakes();
    setItems([]);
    toast.info('تم تفريغ بنك الأخطاء');
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center p-0 sm:p-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      >
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mistakes-title"
          initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="relative w-full sm:max-w-lg max-h-[85vh] bg-surface-card border border-border rounded-t-3xl sm:rounded-2xl shadow-elevated flex flex-col"
          dir="rtl"
        >
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 id="mistakes-title" className="font-bold text-content flex items-center gap-2">
              <Bookmark size={18} className="text-brand" /> بنك الأخطاء
              <span className="text-xs text-content-subtle nums">({items.length})</span>
            </h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-surface-soft" aria-label="إغلاق">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-3">
            {items.length === 0 ? (
              <div className="text-center py-10 text-content-muted">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-surface-soft border border-border flex items-center justify-center mb-3">
                  <BookOpen size={28} className="text-content-subtle" />
                </div>
                <p className="font-semibold text-content">لا أسئلة محفوظة بعد</p>
                <p className="text-xs mt-1">بعد كل جلسة يمكنك اختيار الأسئلة الخاطئة وحفظها هنا.</p>
              </div>
            ) : (
              items.map((q) => (
                <div key={q.id} className="bg-surface-soft border border-border rounded-xl p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-content leading-relaxed">{q.prompt}</p>
                    <button
                      type="button"
                      onClick={() => remove(q.id)}
                      className="text-content-subtle hover:text-danger shrink-0 p-1"
                      aria-label="حذف السؤال"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {q.explanation && <p className="text-[11px] text-content-muted leading-relaxed">{q.explanation}</p>}
                  <div className="flex items-center gap-2 text-[10px] text-content-subtle flex-wrap">
                    {q.source && <span>المصدر: {q.source}</span>}
                    {q.times > 1 && <span className="text-danger">أخطأت فيه {q.times} مرات</span>}
                    {q.at && <span>{new Date(q.at).toLocaleDateString('ar')}</span>}
                  </div>
                </div>
              ))
            )}
          </div>

          {items.length > 0 && (
            <div className="p-4 border-t border-border flex justify-end">
              <button type="button" onClick={clearAll} className="text-xs font-bold text-danger hover:underline inline-flex items-center gap-1">
                <Trash2 size={14} /> تفريغ الكل
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
