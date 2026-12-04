import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2, XCircle, Send, FileText, FolderOpen, Clock, Inbox,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel, Badge,
} from '../../components/ui/Page';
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
    <Page>
      <PageHeader
        icon={Inbox}
        title="مراجعة المحتوى"
        description="دورة النشر: مسودة ← مراجعة ← نشر. النشر يحدّث لوحة التغطية فوراً."
        actions={<Badge tone={total ? 'warn' : 'success'}>{total} عنصر معلّق</Badge>}
      />

      {total === 0 ? (
        <Panel className="p-12 text-center">
          <CheckCircle2 size={28} className="mx-auto text-accent" />
          <p className="mt-3 text-sm text-content-muted">لا عناصر بانتظار المراجعة.</p>
        </Panel>
      ) : (
        <div className="space-y-6">
          {pendingQuestions.length > 0 && (
            <section className="space-y-3">
              <SectionHeader
                icon={FileText}
                title={`أسئلة (${pendingQuestions.length})`}
                description="راجع النص والمصدر ثم انشر أو أعد كمسودة."
              />
              <Panel className="divide-y divide-border overflow-hidden">
                {pendingQuestions.map((q) => (
                  <div key={q.id} className="p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-relaxed text-content">{q.stem}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-content-muted">
                          <span>{subjects.get(q.subjectId) || 'مادة غير معروفة'}</span>
                          <span className="text-content-subtle">·</span>
                          <span>{q.topic || 'عام'}</span>
                          <span className="text-content-subtle">·</span>
                          <span>{QUESTION_TYPES[q.type] || q.type}</span>
                          <span className="text-content-subtle">·</span>
                          <Badge tone={q.status === 'draft' ? 'neutral' : 'warn'}>
                            {q.status === 'draft' ? <Clock size={10} /> : <Send size={10} />}
                            {STATUS_LABELS[q.status]}
                          </Badge>
                        </div>
                        {q.source && <div className="mt-1 text-[11px] text-content-subtle">المصدر: {q.source}</div>}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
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
                    </div>
                  </div>
                ))}
              </Panel>
            </section>
          )}

          {pendingFiles.length > 0 && (
            <section className="space-y-3">
              <SectionHeader
                icon={FolderOpen}
                title={`ملفات (${pendingFiles.length})`}
                description="تحقق من الربط بالمادة والترخيص قبل النشر."
              />
              <Panel className="divide-y divide-border overflow-hidden">
                {pendingFiles.map((f) => (
                  <div key={f.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-content">{f.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-content-muted">
                        <span>{subjects.get(f.subjectId) || 'غير مرتبط'}</span>
                        <span className="text-content-subtle">·</span>
                        <span>{FILE_KINDS[f.kind] || 'ملف'}</span>
                        <Badge tone="warn"><Clock size={10} /> {STATUS_LABELS[f.status] || f.status}</Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button variant="primary" size="sm" onClick={() => { updateFile(f.id, { status: 'published' }); toast.success('نُشر الملف'); }}>
                        <CheckCircle2 size={13} /> نشر
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => { updateFile(f.id, { status: 'rejected' }); toast.info('رُفض الملف'); }}>
                        <XCircle size={13} /> رفض
                      </Button>
                    </div>
                  </div>
                ))}
              </Panel>
            </section>
          )}
        </div>
      )}
    </Page>
  );
}
