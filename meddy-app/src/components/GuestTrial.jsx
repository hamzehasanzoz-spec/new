import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import Button from './ui/Button';
import { Panel } from './ui/Page';

/**
 * GuestTrial — سؤال تجريبي قصير لزائر صفحة الترحيب بلا تسجيل.
 * يستقبل حمولة درس من lessons.js (تُحمَّل كسولاً في Landing)، يكشف الإجابة
 * والشرح فوراً عبر منطقة حيّة، ثم يدعو الزائر لإنشاء حساب.
 */
export default function GuestTrial({ payload, onSignUp }) {
  const [picked, setPicked] = useState(null);
  if (!payload) return null;

  const answered = picked !== null;
  const correct = answered && picked === payload.answer;

  return (
    <Panel as="section" id="guest-trial" aria-label="سؤال تجريبي" className="p-5 text-right">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-brand-ink">سؤال تجريبي</span>
        <span className="text-[11px] text-content-muted">بدون تسجيل</span>
      </div>

      <p dir="auto" className="mt-2 text-sm font-bold leading-relaxed text-content">{payload.prompt}</p>

      <div className="mt-3 grid gap-2" role="group" aria-label="خيارات الإجابة">
        {payload.options.map((option, i) => {
          const isAnswer = answered && i === payload.answer;
          const isWrongPick = answered && i === picked && i !== payload.answer;
          return (
            <button
              key={option}
              type="button"
              aria-disabled={answered || undefined}
              onClick={() => { if (!answered) setPicked(i); }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-right text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                isAnswer
                  ? 'border-success/40 bg-success/10 font-semibold text-success-ink'
                  : isWrongPick
                    ? 'border-danger/40 bg-danger/10 font-semibold text-danger-ink'
                    : answered
                      ? 'border-border bg-surface text-content-muted'
                      : 'border-border bg-surface text-content hover:border-brand/40 hover:bg-brand/5'
              } ${answered ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <span dir="auto">{option}</span>
              {isAnswer && <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />}
              {isWrongPick && <XCircle size={16} aria-hidden="true" className="shrink-0" />}
              {isAnswer && <span className="sr-only">الإجابة الصحيحة</span>}
              {isWrongPick && <span className="sr-only">إجابتك الخاطئة</span>}
            </button>
          );
        })}
      </div>

      <div role="status" aria-live="polite" className={answered ? 'mt-3' : 'sr-only'}>
        {answered && (
          <>
            <p className={`text-sm font-bold ${correct ? 'text-success' : 'text-danger'}`}>
              {correct ? 'إجابة صحيحة.' : 'ليست الإجابة الصحيحة.'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-content-muted">{payload.explanation}</p>
            <div className="mt-4 flex flex-col items-start gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-content-muted">جاهز لأسئلة أكثر؟ أنشئ حسابك المجاني.</span>
              <Button variant="primary" size="sm" onClick={onSignUp}>
                أنشئ حسابك المجاني <ArrowLeft size={15} aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
