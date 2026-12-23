import React, { useEffect, useRef } from 'react';
import { User } from 'lucide-react';
import ErrorState from '../../components/ui/ErrorState';
import MarkdownLite from '../../components/ui/MarkdownLite';
import Skeleton from '../../components/ui/Skeleton';
import { scrollBehavior } from '../../lib/motionPref';

/** ChatMessages — نافذة الرسائل: تمرير داخلي فقط، خطأ قابل لإعادة المحاولة، وحالة كتابة. */
export default function ChatMessages({ messages, loading, chatError, pending, retryLast, isInitialLoading }) {
  const messagesRef = useRef(null);

  // نمرّر نافذة الرسائل نفسها فقط؛ scrollIntoView كان يحرّك الصفحة كلها
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: scrollBehavior() });
  }, [messages, loading]);

  return (
    <div ref={messagesRef} className="flex-1 overflow-y-auto p-3 md:p-5">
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
              </div>
            </div>
          );
        })}

        {isInitialLoading && messages.length <= 1 && (
          <div className="flex h-full items-center justify-center">
            <Skeleton variant="text" count={3} className="mx-4 w-full max-w-md" />
          </div>
        )}
      </div>
    </div>
  );
}
