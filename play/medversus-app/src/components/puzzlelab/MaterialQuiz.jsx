import { useMemo } from "react";
import { QuizRunner } from "@/components/quiz/QuizRunner";

export function MaterialQuiz({ questions, onComplete }) {
  const mapped = useMemo(
    () =>
      questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        options: (() => {
          try {
            const parsed = JSON.parse(question.options_json || "[]");
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        })(),
        answer: question.answer_index,
        explanation: question.explanation,
        source: question.source_label,
      })),
    [questions],
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="panel p-5 sm:p-6">
        <p className="label-mono">Medical Puzzle Lab · your materials</p>
        <h1 className="mt-2 font-heading text-xl font-semibold tracking-tight sm:text-2xl">
          Questions from your own notes
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Every stem below was drafted from an uploaded file and marked reviewed and correct by you.
        </p>
      </div>

      <QuizRunner questions={mapped} onComplete={onComplete} />
    </div>
  );
}