import { ReviewChecklist } from "@/components/materials/ReviewChecklist";

export function MaterialDrafts({ questions, onChanged, emptyText }) {
  if (!questions.length) {
    return (
      <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-[12px] text-muted-foreground">
        {emptyText || "No drafts waiting. Generate questions from a file to start a review."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {questions.map((question) => (
        <ReviewChecklist key={question.id} question={question} onReviewed={onChanged} />
      ))}
    </div>
  );
}