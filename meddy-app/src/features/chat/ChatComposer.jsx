import React, { useEffect, useRef, useState } from 'react';
import { Bot, ChevronDown, Send, X } from 'lucide-react';
import Button from '../../components/ui/Button';

const DEPTH_LABELS = { simple: 'بسيط', medium: 'متوسط', deep: 'عميق' };

/** ChatComposer — حقل السؤال وعمق الإجابة وسياق «اسأل المدرّب». */
export default function ChatComposer({
  input,
  onInputChange,
  onSend,
  loading,
  isUserTyping,
  setIsUserTyping,
  depth,
  onDepthChange,
  askContext,
  onClearAskContext,
}) {
  const textareaRef = useRef(null);
  const [depthOpen, setDepthOpen] = useState(false);

  // عند وصول سؤال من جلسة، نركّز الحقل ونضبط ارتفاعه بعد أن يُرسم النص.
  useEffect(() => {
    if (!askContext) return undefined;
    const timer = setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }, 80);
    return () => clearTimeout(timer);
  }, [askContext]);

  const submit = () => {
    onSend();
    const el = textareaRef.current;
    if (el) el.style.height = 'auto';
  };

  return (
    <div className="border-t border-border bg-surface-card p-3 md:p-4">
      <div className="mx-auto max-w-3xl">
        {askContext && (
          <div className="mb-2 flex items-start gap-2 rounded-xl border border-brand/20 bg-brand/[0.04] px-3 py-2">
            <span className="mt-0.5 shrink-0 text-brand"><Bot size={14} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-brand">سؤالك من الجلسة</p>
              <p className="truncate text-[11px] text-content-muted" title={askContext.context}>
                {askContext.subject ? `${askContext.subject} · ` : ''}{askContext.context}
              </p>
            </div>
            <button
              type="button"
              onClick={onClearAskContext}
              aria-label="إلغاء سؤال الجلسة"
              className="shrink-0 rounded-md p-0.5 text-content-subtle transition-colors hover:text-content"
            >
              <X size={13} />
            </button>
          </div>
        )}

        <div className="relative flex items-end gap-2 rounded-2xl border border-border bg-surface-soft px-3 py-2 transition-all duration-300 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              onInputChange(e.target.value);
              setIsUserTyping(e.target.value.length > 0);
              const el = e.target;
              el.style.height = 'auto';
              el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="اسأل عن أي شيء طبي..."
            aria-label="اكتب سؤالك للمدرّب"
            disabled={loading}
            rows={1}
            className="max-h-[200px] flex-1 resize-none bg-transparent py-2 text-base leading-relaxed text-content placeholder:text-content-muted focus:outline-none"
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={submit}
            disabled={loading || !input.trim()}
            loading={loading}
            className="h-9 w-9 shrink-0 !px-0 rounded-xl"
            aria-label="إرسال"
          >
            {loading ? null : <Send size={16} />}
          </Button>
        </div>

        <div className="mt-2 flex items-center justify-between px-1">
          <div className="relative">
            <button
              type="button"
              onClick={() => setDepthOpen((v) => !v)}
              aria-expanded={depthOpen}
              className="flex items-center gap-1.5 text-xs font-semibold text-content-muted transition-colors duration-200 hover:text-brand"
            >
              <span>عمق الإجابة: {DEPTH_LABELS[depth]}</span>
              <ChevronDown size={14} className={`transition-transform duration-300 ${depthOpen ? 'rotate-180' : ''}`} />
            </button>
            {depthOpen && (
              <div className="absolute bottom-full right-0 z-30 mb-2 w-40 overflow-hidden rounded-xl border border-border bg-surface-card shadow-xl">
                {Object.entries(DEPTH_LABELS).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { onDepthChange(id); setDepthOpen(false); }}
                    aria-pressed={depth === id}
                    className={`w-full px-4 py-2.5 text-start text-sm font-semibold transition-colors duration-200 ${
                      depth === id ? 'bg-brand/10 text-brand' : 'text-content-muted hover:bg-surface'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="hidden text-[11px] text-content-subtle sm:inline">Enter للإرسال · Shift+Enter لسطر جديد</span>
        </div>
      </div>
    </div>
  );
}
