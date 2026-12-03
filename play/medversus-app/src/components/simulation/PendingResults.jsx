import { useState } from "react";
import { Bell, ChevronDown, FlaskConical, Hourglass, Loader2 } from "lucide-react";
import { NOT_READY_MESSAGE } from "@/data/simulationCase";
import { cn } from "@/lib/utils";

function countdown(readyAt, now) {
  const seconds = Math.max(0, Math.ceil((Date.parse(readyAt) - now) / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${(seconds % 60).toString().padStart(2, "0")}`;
}

export function PendingResults({ caseData, orders, seen, now, onOrder, onOpen, busy }) {
  const [openId, setOpenId] = useState(null);
  const [reminder, setReminder] = useState("");

  const readyUnseen = orders.filter(
    (order) => Date.parse(order.ready_at) <= now && !seen.includes(order.testId),
  );
  const available = Object.values(caseData.tests).filter(
    (test) => !orders.some((order) => order.testId === test.id),
  );

  const handleRow = (order) => {
    const test = caseData.tests[order.testId];
    if (Date.parse(order.ready_at) > now) {
      setReminder(NOT_READY_MESSAGE);
      return;
    }
    setReminder("");
    setOpenId(openId === order.testId ? null : order.testId);
    if (!seen.includes(order.testId)) onOpen(order.testId);
  };

  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
        <p className="label-mono">Pending results</p>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          {orders.length} ordered
        </span>
      </div>

      {readyUnseen.length > 0 && (
        <div className="flex items-center gap-2 border-b border-primary/30 bg-primary/10 px-4 py-2.5 text-[12px] font-medium text-primary">
          <Bell className="h-3.5 w-3.5" strokeWidth={2.4} />
          New results available ({readyUnseen.length})
        </div>
      )}

      <div className="px-3 py-3">
        {orders.length === 0 ? (
          <p className="px-1 py-2 text-[12px] text-muted-foreground">Nothing ordered yet. Every result takes time to come back.</p>
        ) : (
          <ul className="space-y-1.5">
            {orders.map((order) => {
              const test = caseData.tests[order.testId];
              const ready = Date.parse(order.ready_at) <= now;
              const isOpen = openId === order.testId;
              return (
                <li key={order.testId}>
                  <button
                    type="button"
                    onClick={() => handleRow(order)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors",
                      ready
                        ? "border-primary/30 bg-primary/5 hover:bg-primary/10"
                        : "border-border/60 bg-card/30 hover:bg-card/60",
                    )}
                  >
                    {ready ? (
                      <FlaskConical className="h-3.5 w-3.5 shrink-0 text-primary" />
                    ) : (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium">{test.name}</span>
                      <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                        {ready ? "Ready" : `Processing · ready in ${countdown(order.ready_at, now)}`}
                      </span>
                    </span>
                    {ready && <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} />}
                  </button>

                  {isOpen && ready && (
                    <div className="mt-1.5 rounded-lg border border-border/60 bg-background/50 px-3 py-2.5">
                      <p className="font-mono text-[11px] leading-relaxed text-foreground/85">{test.result}</p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-primary">{test.finding}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {reminder && (
          <p className="mt-2 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-[11.5px] leading-relaxed text-amber-200">
            {reminder}
          </p>
        )}
      </div>

      {available.length > 0 && (
        <div className="border-t border-border/60 px-3 py-3">
          <p className="label-mono px-1">Order a test</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {available.map((test) => (
              <button
                key={test.id}
                type="button"
                disabled={busy}
                onClick={() => onOrder(test.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/50 px-2.5 py-1 text-[11px] transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
              >
                <Hourglass className="h-2.5 w-2.5" />
                {test.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}