// functions/api/generate-quiz.js — توليد أسئلة تدريبية من مادة الطالب.
// نفس العقد السابق: POST مع Authorization: Bearer <supabase access token>
// → { success, model, sourcesUsed, questions: [{ q, options[4], correct, explanation }] }.
import {
  bearerToken,
  completeText,
  json,
  methodNotAllowed,
  readJson,
  retrieveChunks,
} from '../../server/ai.js';
import { verifyAccessToken } from '../../server/auth.js';
import { preflight, withCors } from '../../server/cors.js';
import { enforceDailyAiBudget, enforceRateLimit } from '../../server/rateLimit.js';

const MAX_QUESTIONS = 20;
const MAX_EXCLUDED = 10;

function cleanText(value, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function buildSystemPrompt(context) {
  return `أنت خبير في كتابة أسئلة الامتحان. أعد **JSON فقط** بدون أي نصوص أخرى أو علامات markdown.
صيغة JSON:
{
  "questions": [
    { "q": "نص السؤال", "options": ["A", "B", "C", "D"], "correct": 0, "explanation": "شرح قصير" }
  ]
}
ملاحظات: "correct" هو رقم الخيار الصحيح (0-3).${context ? `\n\nاستخدم هذه المقاطع كمصدر:\n${context}` : ''}`;
}

function buildProfessorNote(professor) {
  if (!professor || typeof professor !== 'object') return '';
  const name = cleanText(professor.name, 120);
  if (!name) return '';
  const style = cleanText(professor.question_style, 400) || 'عام';
  const focus = cleanText(professor.focus_areas, 400) || 'عام';
  return `\n\n⚠️ **أنت الآن تتقمص شخصية الدكتور (${name})**.\n- نمط الأسئلة المطلوب: ${style}\n- نقاط التركيز: ${focus}\nاجعل جميع الأسئلة تحاكي أسلوب هذا الدكتور تماماً.`;
}

function normalizeQuestion(question) {
  const text = cleanText(question?.q, 2000);
  const options = Array.isArray(question?.options)
    ? question.options.slice(0, 4).map((option) => cleanText(option, 500))
    : [];
  const correct = typeof question?.correct === 'number' ? question.correct : -1;
  if (!text) return null;
  if (options.length !== 4 || options.some((option) => !option)) return null;
  if (!Number.isInteger(correct) || correct < 0 || correct > 3) return null;
  return {
    q: text,
    options,
    correct,
    explanation: cleanText(question?.explanation, 2000),
  };
}

async function handlePost({ request, env }) {
  const body = await readJson(request);
  if (!body || typeof body !== 'object') {
    return json({ error: 'الطلب غير صالح' }, 400);
  }

  const token = bearerToken(request);
  if (!token) return json({ error: 'Authorization مفقود' }, 401);
  const auth = await verifyAccessToken({ env, token });
  if (!auth.ok) return json({ error: auth.error }, auth.status);
  const userId = auth.user.id;

  // حدّ التكلفة قبل الاسترجاع والتوليد: السقف اليومي المشترك أولاً ثم حدّ المستخدم.
  const daily = await enforceDailyAiBudget({ env });
  if (daily) return daily;
  const limited = await enforceRateLimit({
    request, env, userId, preset: 'quiz',
  });
  if (limited) return limited;

  const subject = cleanText(body.subject, 160);
  const topic = cleanText(body.topic, 160);
  const difficulty = cleanText(body.difficulty, 40) || 'متوسط';
  const wanted = Number.isFinite(body.numQuestions)
    ? Math.min(Math.max(Math.round(body.numQuestions), 1), MAX_QUESTIONS)
    : 5;
  const excludeQuestions = Array.isArray(body.excludeQuestions)
    ? body.excludeQuestions.slice(-MAX_EXCLUDED)
    : [];

  // ── 1. استرجاع من ملفات الطالب (اختياري) ──
  let context = '';
  let sourcesUsed = 'general';
  if (body.useFiles !== false) {
    const query = `${subject} ${topic}`.trim() || 'أسئلة طبية';
    const { chunks } = await retrieveChunks({
      env,
      query,
      userId,
      accessToken: token,
      limit: 10,
      threshold: 0.1,
    });
    if (chunks.length) {
      context = chunks
        .map((chunk, index) => `[مصدر ${index + 1} — ${chunk?.filename || 'ملف'}]:\n${chunk?.content || ''}`)
        .join('\n\n---\n\n');
      sourcesUsed = 'files';
    }
  }

  // ── 2. بناء الطلب ──
  const excludePart = excludeQuestions.length
    ? `\n\nلا تكرر هذه الأسئلة:\n${excludeQuestions
      .map((question, index) => `${index + 1}. ${typeof question === 'string' ? cleanText(question, 300) : cleanText(question?.q, 300)}`)
      .join('\n')}`
    : '';

  const userPrompt = `أنشئ ${wanted} سؤال MCQ${subject ? ` في مادة **${subject}**` : ''}${topic ? ` عن موضوع "${topic}"` : ''}.
مستوى الصعوبة: ${difficulty}.

⚠️ **مهم جدًا:**
- التزم بـ **${wanted} سؤال بالضبط**.
- عدّ قبل الإرجاع.
- إذا وصلت إلى ${wanted}، توقف.
- أعد JSON فقط بدون أي نص خارجه.${buildProfessorNote(body.professor)}${excludePart}`;

  // ── 3. التوليد ──
  try {
    const { text, model } = await completeText({
      env,
      request,
      messages: [
        { role: 'system', content: buildSystemPrompt(context) },
        { role: 'user', content: userPrompt },
      ],
      maxTokens: 8000,
      temperature: 0.3,
      jsonMode: true,
    });

    const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return json({ error: 'أعاد المزوّد نصاً ليس JSON صالحاً' }, 502);
    }

    const questions = Array.isArray(parsed?.questions)
      ? parsed.questions.map(normalizeQuestion).filter(Boolean)
      : [];

    if (!questions.length) {
      return json({ error: 'الأسئلة لا تتوافق مع الصيغة المطلوبة' }, 502);
    }

    return json({ success: true, model, sourcesUsed, questions });
  } catch {
    return json({ error: 'فشل التوليد من المزوّد' }, 502);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context || {};
  return withCors(await handlePost({ request, env }), request, env);
}

export function onRequestOptions({ request, env } = {}) {
  return preflight(request, env);
}

export function onRequest() {
  return methodNotAllowed('POST');
}
