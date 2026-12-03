import { chat, maxIterations, toolDefinition } from "@tanstack/ai";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { gatewayModel } from "@/lib/ai.server";
import { requireUser } from "@/lib/auth-middleware";
import { TUTOR_SYSTEM_PROMPT } from "@/lib/tutorPrompt";

const TUTOR_MODEL = "gemini_3_8_flash";

function terms(query) {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2);
}

function rank(entry, words) {
  const haystack = `${entry.title} ${entry.topic} ${entry.keywords || ""} ${entry.summary}`.toLowerCase();
  return words.reduce((total, word) => total + (haystack.includes(word) ? 1 : 0), 0);
}

/**
 * The AI Tutor. Grounded only in the curated KnowledgeEntry table and, for a
 * material question, the verbatim excerpt stored beside that question. Runs on
 * Gemini through the app's AI gateway; the disclaimer is enforced in the prompt.
 */
export const askTutor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      messages: z.array(z.any()).min(1).max(40),
      context: z.string().max(600).optional(),
      questionId: z.string().max(64).optional(),
    }),
  )
  .handler(({ data, context }) => {
    const base44 = context.getBase44();

    const searchKnowledge = toolDefinition({
      name: "search_knowledge_base",
      description:
        "Search the curated Meddy Buddy core medical knowledge base. Call this before answering any clinical question. Returns the closest entries with topic, title, summary and detail.",
      inputSchema: z.object({ query: z.string().min(2).max(300) }),
    }).server(async ({ query }) => {
      const page = await base44.entities.KnowledgeEntry.list({ limit: 60 });
      const entries = page.items ?? [];
      const words = terms(query);
      const ranked = entries
        .map((entry) => ({ entry, score: rank(entry, words) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((item) => item.entry);

      if (ranked.length === 0) {
        return { found: false, entries: [], note: "Nothing in the core knowledge base matches this query." };
      }
      return {
        found: true,
        entries: ranked.map((entry) => ({
          topic: entry.topic,
          title: entry.title,
          summary: entry.summary,
          detail: entry.detail,
        })),
      };
    });

    const getMaterialQuestion = toolDefinition({
      name: "get_material_question",
      description:
        "Read the student's AI-generated question drafted from their own uploaded file, including the verbatim source excerpt it must be grounded in. Only use this when the question is labelled 'From uploaded file'.",
      inputSchema: z.object({ question_id: z.string().min(1).max(64) }),
    }).server(async ({ question_id }) => {
      const record = await base44.entities.GeneratedQuestion.get(question_id).catch((error) => {
        if (error?.status === 404) return null;
        throw error;
      });
      if (!record) return { found: false, note: "No such generated question." };
      return {
        found: true,
        source_label: record.source_label,
        material_name: record.material_name,
        prompt: record.prompt,
        options: JSON.parse(record.options_json || "[]"),
        answer_index: record.answer_index,
        explanation: record.explanation,
        source_excerpt: record.excerpt,
      };
    });

    const contextLines = [
      data.context ? `The student is reviewing: ${data.context}` : "",
      data.questionId
        ? `The question under review has id ${data.questionId}. Call get_material_question with that id before explaining it.`
        : "",
    ].filter(Boolean);

    return chat({
      adapter: gatewayModel(base44, TUTOR_MODEL),
      messages: data.messages,
      systemPrompts: [TUTOR_SYSTEM_PROMPT, ...contextLines],
      tools: [searchKnowledge, getMaterialQuestion],
      agentLoopStrategy: maxIterations(4),
    });
  });