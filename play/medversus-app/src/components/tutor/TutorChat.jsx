import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useChat } from "@tanstack/ai-react";
import { GraduationCap, Loader2, Send, ShieldAlert } from "lucide-react";
import { askTutor } from "@/lib/tutor-fns";
import { TUTOR_DISCLAIMER } from "@/lib/tutorPrompt";

const STARTERS = [
  "Why was the other option wrong?",
  "Explain the mechanism behind the correct answer.",
  "What is the single most discriminating feature?",
];

export function TutorChat({ context, questionId }) {
  const [input, setInput] = useState("");
  const scroller = useRef(null);

  const fetcher = useCallback(
    ({ messages }, { signal }) =>
      askTutor({ data: { messages: messages.slice(-12), context, questionId }, signal }),
    [context, questionId],
  );

  const { messages, sendMessage, isLoading, error } = useChat({ fetcher });

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, isLoading]);

  const submit = (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    sendMessage(text);
  };

  return (
    <div className="flex h-[62vh] max-h-[520px] flex-col">
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {messages.length === 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/50 px-3 py-2.5">
              <GraduationCap className="h-4 w-4 shrink-0 text-primary" />
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Ask about the reasoning behind any answer. I answer only from the core knowledge base, or from the
                source excerpt of a question drafted from your own file.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => sendMessage(starter)}
                  className="rounded-full border border-border/70 bg-card/40 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => {
          const isUser = message.role === "user";
          const text = (message.parts ?? [])
            .filter((part) => part.type === "text")
            .map((part) => part.content)
            .join("\n");
          if (!text) return null;

          return (
            <div key={message.id} className={isUser ? "flex justify-end" : "flex justify-start"}>
              <div
                className={
                  isUser
                    ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary/15 px-3.5 py-2 text-[12.5px] leading-relaxed text-foreground"
                    : "max-w-[92%] rounded-2xl rounded-bl-sm border border-border/60 bg-card/60 px-3.5 py-2.5 text-[12.5px] leading-relaxed"
                }
              >
                {isUser ? (
                  text
                ) : (
                  <div className="space-y-1.5 [&_li]:ml-4 [&_li]:list-disc [&_p]:leading-relaxed [&_strong]:font-semibold">
                    <ReactMarkdown>{text}</ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Checking the knowledge base…
          </div>
        )}

        {error && <p className="text-[11.5px] text-destructive">{error.message || "The tutor could not answer."}</p>}
      </div>

      <form onSubmit={submit} className="border-t border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={600}
            placeholder="Ask the tutor…"
            className="min-w-0 flex-1 rounded-lg border border-border/70 bg-background/50 px-3 py-2 text-[12.5px] outline-none focus:border-primary/50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all hover:brightness-110 disabled:opacity-40"
            aria-label="Send"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
          <ShieldAlert className="mt-0.5 h-2.5 w-2.5 shrink-0 text-amber-300" />
          {TUTOR_DISCLAIMER}
        </p>
      </form>
    </div>
  );
}