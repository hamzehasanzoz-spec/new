import React, { useState, useEffect } from 'react';
import {
  AlertCircle, Download, Trash2, ChevronDown, CheckCircle2, XCircle,
  Lightbulb, BookOpen, Target,
} from 'lucide-react';
import {
  Page, PageHeader, SectionHeader, Panel,
} from './ui/Page';
import Button from './ui/Button';
import EmptyState from './ui/EmptyState';
import { SkeletonList } from './ui/Skeleton';
import {
  listWrongAnswers,
  getWrongAnswersStats,
  deleteWrongAnswer,
  clearAllWrongAnswers,
} from '../lib/wrongAnswers';
import { toast, confirmDialog } from '../lib/toast';
import { friendlyAction } from '../lib/friendlyError';

export default function QuizBank({ session }) {
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState([]);
  const [stats, setStats] = useState({});
  const [filterSubject, setFilterSubject] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const userId = session?.user?.id;

  useEffect(() => {
    loadData();
  }, [filterSubject]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [list, statsData] = await Promise.all([
        listWrongAnswers(userId, { subject: filterSubject || undefined }),
        getWrongAnswersStats(userId),
      ]);
      setAnswers(list);
      setStats(statsData);
    } catch (err) {
      console.error('فشل التحميل:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog('حذف هذا السؤال؟'))) return;
    try {
      await deleteWrongAnswer(id);
      setAnswers((prev) => prev.filter((a) => a.id !== id));
      const newStats = await getWrongAnswersStats(userId);
      setStats(newStats);
      toast.success('تم الحذف');
    } catch (err) {
      toast.error(friendlyAction('حذف السؤال', err));
    }
  };

  const handleClearAll = async () => {
    if (!(await confirmDialog('حذف جميع الأسئلة الخاطئة؟ لا يمكن التراجع.'))) return;
    try {
      await clearAllWrongAnswers(userId);
      setAnswers([]);
      setStats({});
      toast.success('تم حذف جميع الأسئلة');
    } catch (err) {
      toast.error(friendlyAction('حذف الأسئلة', err));
    }
  };

  const exportPdf = async () => {
    try {
      const { exportWrongAnswersPDF } = await import('../lib/pdfExport');
      await exportWrongAnswersPDF(answers, null, filterSubject);
      toast.success('تم تصدير الملف');
    } catch (err) {
      toast.error(friendlyAction('تصدير الملف', err));
    }
  };

  const subjects = Object.keys(stats);
  const total = subjects.reduce((sum, s) => sum + stats[s], 0);

  return (
    <Page>
      <PageHeader
        icon={AlertCircle}
        title="بنك الأخطاء"
        description="أخطاؤك من الجلسات تُحفظ هنا لمراجعتها."
        actions={answers.length > 0 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportPdf}>
              <Download size={14} /> تصدير PDF
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClearAll}>
              <Trash2 size={14} /> حذف الكل
            </Button>
          </div>
        )}
      />

      {subjects.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {subjects.map((s) => {
            const active = filterSubject === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setFilterSubject(active ? '' : s)}
                className={`rounded-xl border p-4 text-right transition-colors ${
                  active
                    ? 'border-brand/30 bg-brand/10'
                    : 'border-border bg-surface-card hover:border-brand/30'
                }`}
              >
                <div className={`nums text-2xl font-bold ${active ? 'text-brand' : 'text-content'}`}>
                  {stats[s]}
                </div>
                <div className={`mt-0.5 truncate text-xs ${active ? 'text-brand' : 'text-content-muted'}`}>
                  {s}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <SkeletonList count={3} />
      ) : answers.length === 0 ? (
        <>
          {filterSubject && (
            <SectionHeader
              icon={BookOpen}
              title="الأسئلة (0)"
              actions={(
                <button
                  type="button"
                  onClick={() => setFilterSubject('')}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  إزالة الفلتر
                </button>
              )}
            />
          )}
          <EmptyState
            variant="compact"
            icon={Target}
            title="لا أسئلة محفوظة بعد"
            description="أخطاؤك من الجلسات ستُجمع هنا تلقائياً."
            className="mx-auto max-w-md"
            imageSize={48}
          />
        </>
      ) : (
        <section className="space-y-3">
          <SectionHeader
            icon={BookOpen}
            title={`الأسئلة (${answers.length})`}
            description={filterSubject ? `مفلترة حسب: ${filterSubject}` : `الإجمالي المحفوظ: ${total}`}
            actions={filterSubject && (
              <button
                type="button"
                onClick={() => setFilterSubject('')}
                className="text-xs font-semibold text-brand hover:underline"
              >
                إزالة الفلتر
              </button>
            )}
          />
          <Panel className="divide-y divide-border overflow-hidden">
            {answers.map((item, idx) => {
              const isExpanded = expandedId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-start gap-3 px-4 py-3.5 text-right transition-colors hover:bg-surface-soft/60"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-danger/10 text-[11px] font-bold text-danger nums">
                      {idx + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-content-subtle">
                        <span>{item.subject || 'مادة غير محددة'}</span>
                        {item.topic && <><span>·</span><span>{item.topic}</span></>}
                        <span>·</span>
                        <span>
                          {new Date(item.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
                        </span>
                      </span>
                      <span className="block text-sm font-semibold leading-relaxed text-content">
                        {item.question}
                      </span>
                    </span>
                    <ChevronDown
                      size={16}
                      className={`mt-1 shrink-0 text-content-subtle transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="space-y-2 border-t border-border bg-surface-soft/40 px-4 py-3">
                      {item.options.map((opt, oi) => {
                        const isCorrect = oi === item.correct_index;
                        const isUserWrong = oi === item.user_answer_index;
                        return (
                          <div
                            key={oi}
                            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                              isCorrect
                                ? 'border-accent/30 bg-accent/10 text-accent'
                                : isUserWrong
                                  ? 'border-danger/30 bg-danger/10 text-danger'
                                  : 'border-border bg-surface-card text-content-muted'
                            }`}
                          >
                            {isCorrect ? <CheckCircle2 size={15} className="shrink-0" />
                              : isUserWrong ? <XCircle size={15} className="shrink-0" />
                                : <span className="w-[15px] shrink-0 text-center text-[11px] font-bold">{String.fromCharCode(65 + oi)}</span>}
                            <span className="flex-1">{opt}</span>
                            {isUserWrong && !isCorrect && (
                              <span className="shrink-0 text-[11px] opacity-80">إجابتك</span>
                            )}
                          </div>
                        );
                      })}

                      {item.explanation && (
                        <div className="flex items-start gap-2 rounded-lg border border-brand/20 bg-brand/5 p-3 text-xs leading-relaxed text-content-muted">
                          <Lightbulb size={14} className="mt-0.5 shrink-0 text-brand" />
                          <span>{item.explanation}</span>
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
                          <Trash2 size={13} /> حذف هذا السؤال
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </Panel>
        </section>
      )}
    </Page>
  );
}
