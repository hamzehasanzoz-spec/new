// functions/api/langgraph.js — مدرب المادة: رد واحد غير متدفّق مع عمق قابل للاختيار.
// الاسم محفوظ لأن الواجهة تستدعيه، لكن التنسيق الفعلي صار طلباً واحداً بسيطاً
// بدل رسم بياني متعدد الخطوات: أسرع، وأرخص، وأقل عرضة للفشل الجزئي.
import {
  bearerToken,
  completeText,
  decodeJwt,
  json,
  methodNotAllowed,
  readJson,
  retrieveChunks,
} from '../../server/ai.js';
import { enforceRateLimit } from '../../server/rateLimit.js';

const GROQ_MODEL_NOTE = 'openai/gpt-oss-20b';

const DEPTH = {
  simple: {
    maxTokens: 220,
    instruction:
      'قواعد الإجابة البسيطة: أجب بإجابة قصيرة جداً ومباشرة، جملة واحدة أو جملتين أو ثلاث على الأكثر. لا تشرح أكثر من اللازم.',
  },
  medium: {
    maxTokens: 700,
    instruction:
      'قواعد الإجابة المتوسطة: أجب بإجابة متوسطة الطول (حوالي فقرة إلى فقرتين)، مع شرح واضح ومفيد وأمثلة موجزة عند الحاجة.',
  },
  deep: {
    maxTokens: 2000,
    instruction:
      'قواعد الإجابة العميقة: أجب بشرح كامل وشامل ودقيق علمياً، مع الأساسيات والتفاصيل والتطبيق العملي والأمثلة. رتب الإجابة في نقاط وفقرات واضحة.',
  },
};

const FORMAT_RULE =
  '\n\nقواعد التنسيق المهمة: نظّم إجابتك بفقرات منفصلة. ضع سطراً فارغاً قبل كل فكرة أو نقطة جديدة. لا تكتب كل النص في سطر واحد. استخدم نقاطاً قصيرة عند تعداد الأفكار. لا تستخدم أي رموز markdown مثل ** أو ## أو * .';

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body || typeof body !== 'object') {
    return json({ error: 'الرسالة فارغة' }, 400);
  }

  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) return json({ error: 'الرسالة فارغة' }, 400);

  const token = typeof body.accessToken === 'string' && body.accessToken
    ? body.accessToken
    : bearerToken(request);
  const payload = decodeJwt(token);
  if (!payload?.sub) {
    return json({ error: 'سجّل الدخول أولاً لإرسال الرسائل' }, 401);
  }

  // حدّ التكلفة قبل أي استرجاع أو توليد: المدرب أغلى من رد عادي.
  const limited = await enforceRateLimit({
    request, env, userId: payload.sub, preset: 'coach',
  });
  if (limited) return limited;

  const depth = Object.prototype.hasOwnProperty.call(DEPTH, body.depth) ? body.depth : 'simple';
  const config = DEPTH[depth];

  const { chunks, error: retrievalError } = await retrieveChunks({
    env,
    query,
    userId: payload.sub,
    accessToken: token,
    limit: 5,
    threshold: 0,
  });

  const contextText = chunks.length
    ? chunks.map((chunk) => chunk?.content || '').filter(Boolean).join('\n\n')
    : '';

  const systemPrompt = contextText
    ? `أنت مساعد طبي ذكي. أجب بناءً على ملفات الطالب أولاً، ثم أكمل من معرفتك الطبية إن لزم.\n\nالنصوص:\n${contextText}\n\n${config.instruction}${FORMAT_RULE}`
    : `أنت مساعد طبي ذكي وشامل. أجب على سؤال الطالب بأسلوب أكاديمي دقيق وواضح.\n\n${config.instruction}${FORMAT_RULE}`;

  try {
    const { text, model } = await completeText({
      env,
      request,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query },
      ],
      maxTokens: config.maxTokens,
      temperature: 0.4,
    });

    return json({
      success: true,
      finalAnswer: text,
      debugInfo: {
        userId: payload.sub,
        chunksFound: chunks.length,
        dbError: retrievalError,
        model,
        preferredModel: GROQ_MODEL_NOTE,
        depth,
      },
    });
  } catch (error) {
    return json({ error: error.message || 'حدث خطأ غير متوقع' }, 500);
  }
}

export function onRequest() {
  return methodNotAllowed('POST');
}
