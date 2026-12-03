import { useEffect, useRef, useState } from "react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { ArrowRight, Check, GripVertical, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function RankingPuzzle({ puzzle, expired, onStopTimer, onScored, onFinish }) {
  const [order, setOrder] = useState(puzzle.initialOrder);
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const done = useRef(false);

  const submit = () => {
    if (done.current) return;
    done.current = true;
    const correct = order.filter((id, index) => puzzle.steps[index].id === id).length;
    setCorrectCount(correct);
    setSubmitted(true);
    onStopTimer();
    onScored({ correct, total: puzzle.steps.length });
  };

  useEffect(() => {
    if (expired) submit();
  }, [expired]);

  const handleDragEnd = (result) => {
    if (!result.destination || submitted) return;
    const next = [...order];
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    setOrder(next);
  };

  if (submitted) {
    return (
      <div className="space-y-4">
        <div className="panel p-5 sm:p-6">
          <span className="label-mono">Review</span>
          <h2 className="mt-2 font-heading text-lg font-semibold tracking-tight">
            {correctCount} of {puzzle.steps.length} steps in the right place
          </h2>
          {expired && <p className="mt-1 text-[12px] text-amber-300">Time ran out, so your order was locked as it stood.</p>}
        </div>

        <ol className="space-y-2.5">
          {puzzle.steps.map((step, index) => {
            const placedAt = order.indexOf(step.id);
            const right = placedAt === index;
            return (
              <li key={step.id} className="panel p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-mono text-[10px] text-primary">
                      {index + 1}
                    </span>
                    <p className="text-sm font-medium leading-snug">{step.label}</p>
                  </div>
                  {right ? (
                    <Check className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={3} />
                  ) : (
                    <X className="mt-1 h-4 w-4 shrink-0 text-destructive" strokeWidth={3} />
                  )}
                </div>
                {!right && (
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    You had it at position {placedAt + 1}.
                  </p>
                )}
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{step.teaching}</p>
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={onFinish}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Finish the lab
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="label-mono">Drag into order</p>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {puzzle.steps.length} steps
          </span>
        </div>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="lab-ranking">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="mt-3 space-y-2.5">
                {order.map((id, index) => {
                  const step = puzzle.steps.find((item) => item.id === id);
                  return (
                    <Draggable key={id} draggableId={id} index={index}>
                      {(dragProvided, snapshot) => (
                        <div
                          ref={dragProvided.innerRef}
                          {...dragProvided.draggableProps}
                          {...dragProvided.dragHandleProps}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
                            snapshot.isDragging
                              ? "border-primary/50 bg-card shadow-lg"
                              : "border-border/70 bg-card/40",
                          )}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/70 font-mono text-[10px] text-muted-foreground">
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1 text-[13px] leading-snug">{step.label}</span>
                          <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        <button
          type="button"
          onClick={submit}
          className="mt-4 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Lock in my order
        </button>
      </div>
    </div>
  );
}