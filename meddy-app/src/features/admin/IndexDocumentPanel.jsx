import React, { useRef, useState } from 'react';
import {
  AlertCircle, CheckCircle2, FileText, Loader2, Sparkles, Upload, X,
} from 'lucide-react';
import { Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { ingestFile, validateIngestFile } from '../../lib/documentIngest';
import { toast } from '../../lib/toast';
import { formatSize } from './adminFormat';

/**
 * IndexDocumentPanel — فهرسة ملف الطالب (PDF/TXT) للمدرّب:
 * استخراج النص في المتصفح ثم إرساله إلى /api/ingest-document ليُحفظ في Supabase.
 */
export default function IndexDocumentPanel({ onIndexed, onClose }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const inputRef = useRef(null);

  const clearInput = () => {
    if (inputRef.current) inputRef.current.value = '';
  };

  const pick = (next) => {
    setSuccess(null);
    if (!next) {
      setFile(null);
      setError('');
      return;
    }
    const problem = validateIngestFile(next);
    setError(problem || '');
    setFile(problem ? null : next);
    if (problem) clearInput();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const problem = !file ? 'اختر ملفاً أولاً.' : validateIngestFile(file);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    setError('');
    setSuccess(null);
    setStage('extracting');
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) throw new Error('سجّل الدخول أولاً لفهرسة الملفات.');
      const result = await ingestFile(file, {
        token,
        onStage: (nextStage) => setStage(nextStage),
      });
      setSuccess({ filename: file.name, ...result });
      toast.success('تمت فهرسة الملف وأصبح متاحاً للمدرّب');
      onIndexed?.(result);
      setFile(null);
      clearInput();
    } catch (err) {
      const message = typeof err?.message === 'string' && err.message.trim()
        ? err.message
        : 'تعذّرت فهرسة الملف. حاول مرة أخرى.';
      setError(message);
    } finally {
      setBusy(false);
      setStage('');
    }
  };

  return (
    <Panel id="index-document-panel" className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-bold text-content">
            <Sparkles size={16} className="shrink-0 text-brand" aria-hidden="true" />
            فهرسة ملف للمدرّب
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-content-muted">
            نستخرج النص في جهازك ثم نضيفه لملفاتك ليستعين به المدرّب في إجاباته. PDF أو TXT حتى 10MB.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق فهرسة الملف"
            className="rounded-lg p-1.5 text-content-subtle transition-colors hover:bg-surface-soft hover:text-content"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="index-document-file"
            className="mb-1 block text-xs font-semibold text-content-muted"
          >
            اختر ملف PDF أو TXT
          </label>
          <input
            ref={inputRef}
            id="index-document-file"
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={(e) => pick(e.target.files?.[0] || null)}
            disabled={busy}
            aria-describedby="index-document-help"
            className="block w-full text-xs text-content-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-white disabled:opacity-60"
          />
          <p id="index-document-help" className="mt-1 text-[11px] text-content-subtle">
            حد النص المفهرس 80,000 حرف — قسّم الملفات الأطول إلى أجزاء.
          </p>
        </div>

        {file && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-soft px-3 py-2 text-xs text-content">
            <FileText size={14} className="shrink-0 text-brand" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="nums shrink-0 text-content-subtle">{formatSize(file.size)}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" size="sm" disabled={!file || busy} loading={busy}>
            {busy ? null : <Upload size={15} aria-hidden="true" />}
            {busy ? 'جارٍ الفهرسة...' : 'فهرسة الملف'}
          </Button>
        </div>
      </form>

      {busy && (
        <p role="status" aria-live="polite" className="mt-3 flex items-center gap-2 text-xs text-content-muted">
          <Loader2 size={14} className="animate-spin text-brand" aria-hidden="true" />
          {stage === 'extracting'
            ? 'جارٍ قراءة الملف واستخراج النص…'
            : 'جارٍ توليد التمثيلات الدلالية وحفظ المقتطفات…'}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger-ink"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-3 flex items-start gap-2 rounded-lg border border-success/20 bg-success/10 px-3 py-2 text-xs leading-relaxed text-success-ink"
        >
          <CheckCircle2 size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            تمت فهرسة «{success.filename}» في <b className="nums">{success.chunks}</b> مقتطفاً، وأصبح متاحاً للمدرّب.
          </span>
        </p>
      )}
    </Panel>
  );
}
