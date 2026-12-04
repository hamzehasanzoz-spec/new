import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Send, FileText, FolderOpen, Clock } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { getFacultyTracks, FACULTIES } from '../../content/curriculum';
import {
  getQuestions, getFiles, setQuestionStatus, deleteQuestion, updateFile,
  CONTENT_EVENT, QUESTION_TYPES, FILE_KINDS, STATUS_LABELS,
} from './contentStore';
import { toast } from '../../lib/toast';

function subjectMap() {
  const map = new Map();
  FACULTIES.forEach((f) => getFacultyTracks(f.id).forEach((tr) => tr.units.forEach((u) => (u.subjects || []).forEach((s) => {
    map.set(s.id, s.ar);
  }))));
  return map;
}

export default function ReviewQueue() {
  const [questions, setQuestions] = useState(() => getQuestions());
  const [files, setFiles] = useState(() => getFiles());

  useEffect(() => {
    const refresh = () => { setQuestions(getQuestions()); setFiles(getFiles()); };
    window.addEventListener(CONTENT_EVENT, refresh);
    return () => window.removeEventListener(CONTENT_EVENT, refresh);
  }, []);

  const subjects = useMemo(subjectMap, []);
  const pendingQuestions = questions.filter((q) => q.status === 'draft' || q.status === 'review');
  const pendingFiles = files.filter((f) => f.status === 'review' || f.status === 'draft');
  const total = pendingQuestions.length + pendingFiles.length;

  const publishQuestion = (q) => {
    setQuestionStatus(q.id, 'published');
    toast.success('نُشر السؤال — تحدثت التغطية تلقائياً');
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-content">مراجعة المحتوى</h2>
          <p className="text-xs text-content-muted">مسودة → مراجعة → نشر. النشر يحدّث لوحة التغطية فوراً.</p>
        </div>
        <span className="text-[11px] text-content-subtle bg-surface-soft border border-border rounded-full px-3 py-1 nums">
          {total} عنصر
        </span>
      </div>

      {total === 0 ? (
        <Card variant="default" className="p-8 text-center text-content-muted" hover={false}>
          لا عناصر بانتظار المراجعة.
        </Card>
      ) : (
        <>
          {pendingQuestions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-content flex items-center gap-2">
                <FileText size={15} className="text-brand" /> أسئلة ({pendingQuestions.length})
              </h3>
              {pendingQuestions.map((q) => (
                <Card key={q.id} variant="default" className="p-3 space-y-2" hover={false}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-content leading-relaxed">{q.stem}</div>
                      <div className="text-[10px] text-content-subtle mt-1">
                        {subjects.get(q.subjectId) || 'مادة غير معروفة'} · {q.topic || 'عام'} · {QUESTION_TYPES[q.type] || q.type}
                        {' · '}<span className={q.status === 'draft' ? 'text-content-muted' : 'text-warn'}>{STATUS_LABELS[q.status]}</span>
                      </div>
                      {q.source && <div className="text-[10px] text-content-subtle">المصدر: {q.source}</div>}
                    </div>
                    <span className="text-[10px] text-content-subtle whitespace-nowrap">{q.options?.length || 0} خيارات</span>
                  </div>
                  <div className="flex gap-1.5 justify-end flex-wrap">
                    {q.status === 'draft' ? (
                      <Button variant="outline" size="sm" onClick={() => { setQuestionStatus(q.id, 'review'); toast.success('أُرسل للمراجعة'); }}>
                        <Send size={13} /> إرسال للمراجعة
                      </Button>
                    ) : (
                      <>
                        <Button variant="primary" size="sm" onClick={() => publishQuestion(q)}>
                          <CheckCircle2 size={13} /> نشر
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => { setQuestionStatus(q.id, 'draft'); toast.info('أُعيد كمسودة'); }}>
                          <XCircle size={13} /> إرجاع
                        </Button>
                      </>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => { deleteQuestion(q.id); toast.info('حُذف'); }}>
                      <XCircle size={13} /> حذف
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {pendingFiles.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-content flex items-center gap-2">
                <FolderOpen size={15} className="text-brand" /> ملفات ({pendingFiles.length})
              </h3>
              {pendingFiles.map((f) => (
                <Card key={f.id} variant="default" className="p-3 flex items-center justify-between gap-2" hover={false}>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-content truncate">{f.title}</div>
                    <div className="text-[10px] text-content-subtle">
                      {subjects.get(f.subjectId) || 'غير مرتبط'} · {FILE_KINDS[f.kind] || 'ملف'}
                      {' · '}<span className="text-warn inline-flex items-center gap-1"><Clock size={10} />{STATUS_LABELS[f.status] || f.status}</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button variant="primary" size="sm" onClick={() => { updateFile(f.id, { status: 'published' }); toast.success('نُشر الملف'); }}>
                      <CheckCircle2 size={13} /> نشر
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { updateFile(f.id, { status: 'rejected' }); toast.info('رُفض الملف'); }}>
                      <XCircle size={13} /> رفض
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
