import { AnimatePresence, motion } from "framer-motion";
import { Plus, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export default function TestList({ tests, ordered, onOrder, accent }) {
  return (
    <div className="space-y-2">
      {tests.map((test) => {
        const isOrdered = ordered.includes(test.id);
        return (
          <div
            key={test.id}
            className={cn(
              "overflow-hidden rounded-xl border transition-colors",
              isOrdered
                ? "border-white/[0.12] bg-white/[0.04]"
                : "border-white/[0.07] bg-white/[0.02] hover:border-white/20"
            )}
          >
            <button
              type="button"
              onClick={() => onOrder(test.id)}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5"
            >
              <FlaskConical
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: isOrdered ? accent : "rgba(255,255,255,0.3)" }}
              />
              <span
                className={cn(
                  "flex-1 text-start text-[12.5px] leading-snug",
                  isOrdered ? "text-white/55" : "text-white/85"
                )}
              >
                {test.name}
              </span>
              <span className="shrink-0 text-[10px] text-white/25">{test.category}</span>
              {!isOrdered && <Plus className="h-3.5 w-3.5 shrink-0 text-white/30" />}
            </button>
            <AnimatePresence initial={false}>
              {isOrdered && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <p
                    className="num border-t border-white/[0.07] px-3.5 py-2.5 text-[12px] leading-relaxed text-white/60"
                    style={{ borderInlineStartWidth: 2, borderInlineStartColor: accent }}
                  >
                    {test.result}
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