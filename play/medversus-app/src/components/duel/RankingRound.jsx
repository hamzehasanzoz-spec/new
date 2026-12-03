import { useState } from "react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { Check, GripVertical, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function RankingRound({ caseData, onScored, onContinue }) {
  const ranking = caseData.ranking;
  const [order, setOrder] = useState(ranking.items.map((item) => item.id));
  const [submitted, setSubmitted] = useState(false);
  const itemsById = Object.fromEntries(ranking.items.map((item) => [item.id, item]));

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const next = [...order];
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    setOrder(next);
  };

  const submit = () => {
    setSubmitted(true);
    onScored({
      correct: order.filter((id, index) => ranking.correctOrder[index] === id).length,
      total: ranking.items.length,
    });
  };

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <span className="label-mono">Phase 3 · The differential</span>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">Rank the differential</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ranking.scenario}</p>
        <p className="mt-3 text-sm font-medium">{ranking.prompt}</p>
      </div>

      <div className="panel p-5 sm:p-6">
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="differential-ranking">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2.5">
                {order.map((id, index) => {
                  const item = itemsById[id];
                  const correctPosition = ranking.correctOrder[index] === id;
                  return (
                    <Draggable key={id} draggableId={id} index={index} isDragDisabled={submitted}>
                      {(dragProvided, snapshot) => (
                        <div
                          ref={dragProvided.innerRef}
                          {...dragProvided.draggableProps}
                          {...dragProvided.dragHandleProps}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
                            submitted
                              ? correctPosition
                                ? "border-primary/50 bg-primary/10"
                                : "border-destructive/40 bg-destructive/10"
                              : snapshot.isDragging
                                ? "border-primary/50 bg-card shadow-lg"
                                : "border-border/70 bg-card/40",
                          )}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/70 font-mono text-[10px] text-muted-foreground">
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">{item.label}</span>
                            {submitted && (
                              <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">
                                {item.note}
                              </span>
                            )}
                          </span>
                          {submitted ? (
                            correctPosition ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                            ) : (
                              <X className="h-3.5 w-3.5 shrink-0 text-destructive" strokeWidth={3} />
                            )
                          ) : (
                            <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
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

        {!submitted ? (
          <button
            type="button"
            onClick={submit}
            className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            Lock in my ranking
          </button>
        ) : (
          <button
            type="button"
            onClick={onContinue}
            className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            Finish the case
          </button>
        )}
      </div>
    </div>
  );
}