import React, { useEffect, useRef } from 'react';
import { CheckCircle2, FileText, Flag, Sparkles, User } from 'lucide-react';
import ErrorState from '../../components/ui/ErrorState';
import MarkdownLite from '../../components/ui/MarkdownLite';
import Skeleton from '../../components/ui/Skeleton';
import { scrollBehavior } from '../../lib/motionPref';
import ReportAnswerDialog from './ReportAnswerDialog';

/** شارة المصادر تحت رد المدرّب: من ملفات الطالب أم إجابة عامة. */
function AnswerSources({ mode, sources }) {
  const list = Array.isArray(sources) ? sources : [];
  if (list.length > 0) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full border border-brand/20 bg-brand/5 px-2 py-0.5 text-[10px] font-bold text-brand-ink">
          <FileText size={11} aria-hidden="true" />
          من ملفاتك
        </span>
        {list.slice(0, 3).map((source, sourceIndex) => {
          const score = typeof source.similarity === 'number'
            ? ` · ${Math.round(source.similarity * 100)}%`
            : '';
          return (
            <span
              key={`${source.title}-${sourceIndex}`}
              dir="auto"
              title={source.title}
              className="max-w-[180px] truncate rounded-full border border-border bg-surface-soft px-2 py-0.5 text-[10px] font-semibold text-content-muted"
            >
              {source.title}{score}
            </span>
          );
        })}
        {list.length > 3 && (
          <span className="rounded-full border border-border bg-surface-soft px-2 py-0.5 text-[10px] font-semibold text-content-muted">
            +{list.length - 3}
          </span>
        )}
      </div>
    );
  }
  if (mode === 'general') {
    return (
      <div className="mt-2 flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-soft px-2 py-0.5 text-[10px] font-semibold text-content-muted">
          <Sparkles size={11} aria-hidden="true" />
          إجابة عامة
        </span>
      </div>
    );
  }
  return null;
}

/** ChatMessages — نافذة الرسائل: تمرير داخلي فقط، خطأ قابل لإعادة المحاولة، وحالة كتابة. */
export default function ChatMessages({
  messages, loading, chatError, pending, retryLast, isInitialLoading,
  followUps = [], onSuggestion, reportedIndexes = [], onReport,
  reportDraft, onCloseReport, onSubmitReport,
}) {
  const messagesRef = useRef(null);

  // نمرّر نافذة الرسائل نفسها فقط؛ scrollIntoView كان يحرّك الصفحة كلها
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: scrollBehavior() });
  }, [messages, loading]);

  return (
    <>
    <div ref={messagesRef} aria-busy={loading || undefined} className="flex-1 overflow-y-auto p-3 md:p-5">
      <div className="mx-auto max-w-3xl space-y-4">
        {chatError && (
          <div className="flex justify-center">
            <ErrorState
              error={chatError.message}
              title={chatError.title}
              onRetry={chatError.retryable && pending ? retryLast : undefined}
              className="w-full max-w-md"
            />
          </div>
        )}

        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          const isEmpty = !isUser && msg.content === '' && loading;
          const canReport = !isUser && !isEmpty && !!msg.content && !msg.greeting;
          const isReported = reportedIndexes.includes(i);

          return (
            <div key={`${msg.role}-${i}`} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''} animate-fade-in`}>
              {!isUser ? (
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand/20 bg-brand/10 text-xs font-bold text-brand">
                  M
                </div>
              ) : (
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-soft text-content">
                  <User size={16} />
                </div>
              )}

              <div className={`flex max-w-[85%] flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`
                    ${isUser
                      ? 'rounded-2xl rounded-tr-sm bg-brand px-5 py-3 text-white'
                      : 'pt-1 text-[15px] leading-relaxed text-content'
                    }
                  `}
                >
                  {isEmpty ? (
                    <div className="flex h-6 items-center gap-2 text-sm text-content-muted">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand" style={{ animationDelay: '0ms' }} />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand" style={{ animationDelay: '150ms' }} />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand" style={{ animationDelay: '300ms' }} />
                      </span>
                      <span>يكتب الآن...</span>
                    </div>
                  ) : isUser ? (
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  ) : (
                    <MarkdownLite text={msg.content} />
                  )}
                </div>
                {!isUser && !isEmpty && msg.content && (
                  <>
                    <AnswerSources mode={msg.mode} sources={msg.sources} />
                    {canReport && (
                      <button
                        type="button"
                        onClick={() => { if (!isReported) onReport(i); }}
                        aria-disabled={isReported || undefined}
                        aria-haspopup={isReported ? undefined : 'dialog'}
                        className={`mt-1 inline-flex items-center gap-1 self-start rounded px-1 py-0.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                          isReported ? 'cursor-default text-content-muted' : 'cursor-pointer text-content-muted hover:text-content'
                        }`}
                      >
                        {isReported
                          ? <CheckCircle2 size={11} aria-hidden="true" />
                          : <Flag size={11} aria-hidden="true" />}
                        {isReported ? 'تم إرسال البلاغ' : 'الإبلاغ عن خطأ'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}

        {followUps.length > 0 && onSuggestion && (
          <div role="group" aria-label="أسئلة متابعة مقترحة" className="ms-11 flex flex-wrap gap-2">
            {followUps.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => onSuggestion(text)}
                className="rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                {text}
              </button>
            ))}
          </div>
        )}

        {isInitialLoading && messages.length <= 1 && (
          <div className="flex h-full items-center justify-center">
            <Skeleton variant="text" count={3} className="mx-4 w-full max-w-md" />
          </div>
        )}
      </div>
    </div>
    {reportDraft && (
      <ReportAnswerDialog
        question={reportDraft.question}
        answer={reportDraft.answer}
        onClose={onCloseReport}
        onSubmit={onSubmitReport}
      />
    )}
    </>
  );
}
