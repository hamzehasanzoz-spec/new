import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const DRAFT_MODEL = "gemini_3_8_flash";
const DRAFTS_PER_RUN = 3;
const MAX_QUESTIONS_PER_MATERIAL = 12;
const EXCERPT_LIMIT = 1600;

const EXTRACT_SCHEMA = {
  type: "object",
  properties: {
    excerpt: {
      type: "string",
      description: "The most teaching-dense passage of the document, copied verbatim",
    },
    facts: {
      type: "array",
      items: { type: "string" },
      description: "Six to twelve atomic medical facts stated explicitly in the document",
    },
  },
  required: ["excerpt", "facts"],
};

const QUESTION_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          prompt: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          answer_index: { type: "integer" },
          explanation: { type: "string" },
        },
        required: ["prompt", "options", "answer_index", "explanation"],
      },
    },
  },
  required: ["questions"],
};

function assertOwned(record, user) {
  if (record.created_by_id !== user.id) {
    throw Object.assign(new Error("That material belongs to another account"), { status: 403 });
  }
}

function validQuestion(question) {
  const options = Array.isArray(question?.options) ? question.options.filter((item) => typeof item === "string" && item.trim()) : [];
  const index = Number(question?.answer_index);
  return (
    typeof question?.prompt === "string" &&
    question.prompt.trim().length > 12 &&
    options.length === 4 &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < 4 &&
    typeof question?.explanation === "string" &&
    question.explanation.trim().length > 12
  );
}

/**
 * Reads one uploaded document and drafts three multiple-choice questions that are
 * answerable only from its own text. Every draft lands in "pending" and cannot be
 * played until the student marks it reviewed.
 */
export const generateMaterialQuestions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ materialId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const material = await base44.entities.StudyMaterial.get(data.materialId);
    assertOwned(material, context.user);

    if (material.status !== "ready") {
      throw Object.assign(new Error("This file is still being processed. Try again in a moment."), { status: 400 });
    }

    const existing = await base44.entities.GeneratedQuestion.count({ material_id: material.id });
    if (existing >= MAX_QUESTIONS_PER_MATERIAL) {
      throw Object.assign(
        new Error(`You already have ${existing} questions from this file. Review them before generating more.`),
        { status: 429 },
      );
    }

    const extraction = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url: material.file_uri,
      json_schema: EXTRACT_SCHEMA,
    });

    if (extraction.status !== "success" || !extraction.output?.excerpt) {
      throw Object.assign(
        new Error(
          extraction.details
            ? `This file could not be read: ${extraction.details}`
            : "This file could not be read. A text-based PDF works best.",
        ),
        { status: 422 },
      );
    }

    const excerpt = String(extraction.output.excerpt).slice(0, EXCERPT_LIMIT);
    const facts = Array.isArray(extraction.output.facts) ? extraction.output.facts.slice(0, 12) : [];

    const draft = await base44.integrations.Core.InvokeLLM({
      model: DRAFT_MODEL,
      prompt: `You are writing exam-style multiple-choice questions for a medical student, strictly grounded in ONE uploaded document.

SOURCE DOCUMENT: ${material.file_name}

VERBATIM EXCERPT FROM THE DOCUMENT:
"""
${excerpt}
"""

FACTS STATED EXPLICITLY IN THE DOCUMENT:
${facts.map((fact, index) => `${index + 1}. ${fact}`).join("\n")}

TASK
Write exactly ${DRAFTS_PER_RUN} multiple-choice questions.

HARD RULES
- Every fact in every question, option and explanation must be stated in the excerpt or the facts list above. Do not add outside knowledge, doses, guideline years, or numbers that are not in that material.
- If the material does not contain enough distinct teachable facts for ${DRAFTS_PER_RUN} questions, return fewer rather than inventing anything.
- Each question has exactly 4 options. Exactly one is unambiguously correct and the other three are clearly wrong to a student who read the material.
- Do not use "all of the above" or "none of the above".
- The explanation states why the correct option is right AND why the strongest distractor is wrong, using only the material.
- answer_index is the zero-based index of the correct option.`,
      response_json_schema: QUESTION_SCHEMA,
    });

    const questions = (Array.isArray(draft?.questions) ? draft.questions : []).filter(validQuestion).slice(0, DRAFTS_PER_RUN);

    if (questions.length === 0) {
      throw Object.assign(new Error("No usable questions could be drafted from this file. Try a text-based PDF."), {
        status: 422,
      });
    }

    const profiles = await base44.entities.StudentProfile.filter(
      { created_by_id: context.user.id },
      { limit: 1 },
    );
    const track = profiles.items?.[0]?.track || "medicine";

    const records = await base44.entities.GeneratedQuestion.bulkCreate(
      questions.map((question) => ({
        material_id: material.id,
        material_name: material.file_name || material.title,
        track,
        prompt: question.prompt.trim(),
        options_json: JSON.stringify(question.options.map((option) => option.trim())),
        answer_index: Number(question.answer_index),
        explanation: question.explanation.trim(),
        excerpt,
        source_label: `From uploaded file: ${material.file_name || material.title}`,
        status: "pending",
        checks_json: "{}",
      })),
    );

    return { created: records.length, materialId: material.id };
  });

/**
 * Records the reviewer's checklist. All three checks must be ticked before a draft
 * is allowed into the playable pool.
 */
export const reviewMaterialQuestion = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      factCorrect: z.boolean(),
      answerUnambiguous: z.boolean(),
      explanationClear: z.boolean(),
      reject: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const record = await base44.entities.GeneratedQuestion.get(data.id);
    assertOwned(record, context.user);

    const checks = {
      fact_correct: data.factCorrect,
      answer_unambiguous: data.answerUnambiguous,
      explanation_clear: data.explanationClear,
    };

    if (data.reject) {
      return base44.entities.GeneratedQuestion.update(record.id, {
        status: "rejected",
        checks_json: JSON.stringify(checks),
        reviewed_at: new Date().toISOString(),
      });
    }

    if (!data.factCorrect || !data.answerUnambiguous || !data.explanationClear) {
      throw Object.assign(
        new Error("All three checks are required before a question can be played."),
        { status: 400 },
      );
    }

    return base44.entities.GeneratedQuestion.update(record.id, {
      status: "reviewed",
      checks_json: JSON.stringify(checks),
      reviewed_at: new Date().toISOString(),
    });
  });