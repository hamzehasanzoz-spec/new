import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export default function QuestionList({ questions, asked, onAsk, accent }) {
  return (
    <div className="space-y-2">
      {questions.map((question) => {
        const isAsked = asked.includes(question.id);
        return (
          <div
            key={question.id}
            className={cn(
              "overflow-hidden rounded-xl border transition-colors",
              isAsked
                ? "border-white/[0.12] bg-white/[0.04]"
                : "border-white/[0.07] bg-white/[0.02] hover:border-white/20"
            )}
          >
            <button
              type="button"
              onClick={() => onAsk(question.id)}
              className="flex w-full items-start gap-2.5 px-3.5 py-3"
            >
              <span
                className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: isAsked ? accent : "rgba(255,255,255,0.25)" }}
              />
              <span
                className={cn(
                  "flex-1 text-[12.5px] leading-snug",
                  isAsked ? "text-white/55" : "text-white/85"
                )}
              >
                {question.question}
              </span>
              {!isAsked && <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/30" />}
            </button>
            <AnimatePresence initial={false}>
              {isAsked && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <p className="border-t border-white/[0.07] px-3.5 py-2.5 text-[12px] leading-relaxed text-white/60">
                    {question.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}