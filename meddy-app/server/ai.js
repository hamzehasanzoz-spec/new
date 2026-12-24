// ai.js — منطق مشترك بين دوال Cloudflare Pages التي تتحدث إلى مزوّدي الذكاء الاصطناعي.
//
// يعمل كما هو على Workers وكما هو على Node 18+ (Request/Response/atob متاحة في الاثنين)،
// فلا حاجة إلى Buffer أو إلى أي حزمة خادم ثقيلة. المفاتيح تُقرأ من بيئة الصفحة (context.env)
// ولا تصل إلى المتصفح أبداً.

export const GROUNDING_INSTRUCTIONS = `
تنبيه هام: أنت مساعد ذكاء اصطناعي طبي. يجب أن تعتمد فقط على المقتطفات السياقية المرفقة.
إذا لم تجد الإجابة داخل المقتطفات، يجب أن تقول صراحةً: "أنا آسف، لا أعرف."
لا تستخدم معرفتك العامة أو افتراضاتك الشخصية.
`;

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const JINA_EMBEDDINGS_URL = 'https://api.jina.ai/v1/embeddings';

// النماذج بالترتيب: الأول يخدم معظم الطلبات، والآخران احتياط سريع.
export const GROQ_CHAT_MODELS = [
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-120b',
  'llama-3.1-8b-instant',
];

export const OPENROUTER_MODELS = [
  'nvidia/nemotron-3-super-120b-a12b:free',
  'google/gemma-4-31b-it:free',
];

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

export function methodNotAllowed(allow = 'POST') {
  return json({ error: 'Method not allowed' }, 405, { Allow: allow });
}

/** أول متغيّر بيئة غير فارغ من الأسماء المعطاة (يدعم الأسماء القديمة والجديدة). */
export function envValue(env, ...names) {
  for (const name of names) {
    const raw = env?.[name];
    if (typeof raw === 'string' && raw.trim()) return raw.trim();
  }
  return '';
}

export function parseKeys(value) {
  return String(value || '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);
}

/** فك توكن Supabase محلياً بلا تحقق من التوقيع (التحقق الحقيقي في Supabase). */
export function decodeJwt(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function bearerToken(request) {
  const header = request.headers.get('authorization') || '';
  return header.replace(/^Bearer\s+/i, '').trim();
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function shuffled(list) {
  return [...list].sort(() => Math.random() - 0.5);
}

function siteReferer(env, request) {
  return envValue(env, 'SITE_URL')
    || request?.headers?.get('origin')
    || 'https://meddy-buddy.pages.dev';
}

function streamHeaders(provider, model, extra = {}) {
  return {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
    'X-Provider': provider,
    'X-Model': model,
    ...extra,
  };
}

/**
 * يجرّب Groq بكل المفاتيح والنماذج ثم OpenRouter، ويعيد بثّ الرد كما هو.
 * يعيد Response جاهزاً: إمّا stream من المزوّد أو 502 مع تفاصيل الأخطاء.
 */
export async function streamCompletion({
  env, request, messages, maxTokens = 4000, temperature = 0.4,
}) {
  const groqKeys = parseKeys(envValue(env, 'GROQ_API_KEYS', 'VITE_GROQ_API_KEYS'));
  const openrouterKey = envValue(env, 'OPENROUTER_KEY', 'VITE_OPENROUTER_KEY');
  const errors = [];

  for (const apiKey of shuffled(groqKeys)) {
    for (const model of GROQ_CHAT_MODELS) {
      try {
        const upstream = await fetch(GROQ_CHAT_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages,
            temperature,
            max_completion_tokens: maxTokens,
            stream: true,
          }),
        });

        if (!upstream.ok) {
          const text = await upstream.text().catch(() => '');
          errors.push(`groq*${apiKey.slice(-6)}/${model}: HTTP ${upstream.status} ${text.slice(0, 60)}`);
          continue;
        }

        return new Response(upstream.body, {
          status: 200,
          headers: streamHeaders('groq', model, { 'X-Key-Hint': apiKey.slice(-6) }),
        });
      } catch (error) {
        errors.push(`groq/${model}: ${error.message}`);
      }
    }
  }

  if (!groqKeys.length) errors.push('groq: GROQ_API_KEYS مفقود');

  if (openrouterKey) {
    for (const model of OPENROUTER_MODELS) {
      try {
        const upstream = await fetch(OPENROUTER_CHAT_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openrouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': siteReferer(env, request),
            'X-Title': 'MEDDY BUDDY',
          },
          body: JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
            stream: true,
          }),
        });

        if (!upstream.ok) {
          const text = await upstream.text().catch(() => '');
          errors.push(`or/${model}: HTTP ${upstream.status} ${text.slice(0, 60)}`);
          continue;
        }

        return new Response(upstream.body, {
          status: 200,
          headers: streamHeaders('openrouter', model),
        });
      } catch (error) {
        errors.push(`or/${model}: ${error.message}`);
      }
    }
  }

  return json({ error: 'تعذر الاتصال بجميع المزودين', details: errors }, 502);
}

/**
 * رد غير متدفّق (JSON). يستخدمه مولّد الأسئلة والمدرب لأن كليهما يحتاج النص كاملاً قبل التحقق منه.
 * يرمي خطأً يحمل ملخّص المحاولات إن فشلت كلها.
 */
export async function completeText({
  env, request, messages, maxTokens = 700, temperature = 0.4, jsonMode = false,
}) {
  const groqKeys = parseKeys(envValue(env, 'GROQ_API_KEYS', 'VITE_GROQ_API_KEYS'));
  if (!groqKeys.length) {
    throw new Error('مفتاح الذكاء الاصطناعي GROQ_API_KEYS غير مضبوط على الخادم.');
  }

  const errors = [];
  for (const apiKey of shuffled(groqKeys)) {
    for (const model of GROQ_CHAT_MODELS) {
      try {
        const upstream = await fetch(GROQ_CHAT_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          }),
        });

        if (!upstream.ok) {
          const text = await upstream.text().catch(() => '');
          errors.push(`${model}: HTTP ${upstream.status} ${text.slice(0, 80)}`);
          continue;
        }

        const data = await upstream.json();
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim()) return { text, model };
        errors.push(`${model}: رد فارغ`);
      } catch (error) {
        errors.push(`${model}: ${error.message}`);
      }
    }
  }

  const error = new Error(`تعذّر الحصول على رد. التفاصيل: ${errors.slice(0, 2).join(' | ') || 'لا تفاصيل'}`);
  error.attempts = errors;
  throw error;
}

/**
 * استرجاع مقتطفات من ملفات الطالب (RAG). اختياري بالكامل:
 * بلا مفاتيح Jina/Supabase يعود فارغاً بلا خطأ، ويُكمل الرد من المعرفة العامة.
 */
export async function retrieveChunks({
  env, query, userId, accessToken = '', limit = 5, threshold = 0,
}) {
  const jinaKey = envValue(env, 'JINA_API_KEY', 'VITE_JINA_API_KEY');
  const supabaseUrl = envValue(env, 'VITE_SUPABASE_URL', 'SUPABASE_URL');
  const supabaseKey = envValue(env, 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');

  if (!jinaKey || !supabaseUrl || !supabaseKey || !userId) {
    return { chunks: [], error: null };
  }

  try {
    const embeddingResponse = await fetch(JINA_EMBEDDINGS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jinaKey}` },
      body: JSON.stringify({
        model: 'jina-embeddings-v3',
        input: [query],
        task: 'retrieval.query',
        dimensions: 1024,
      }),
    });
    if (!embeddingResponse.ok) return { chunks: [], error: null };

    const embeddingData = await embeddingResponse.json();
    const embedding = embeddingData?.data?.[0]?.embedding;
    if (!embedding) return { chunks: [], error: null };

    const matchResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/match_document_chunks`,
      {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${accessToken || supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query_embedding: embedding,
          match_threshold: threshold,
          match_count: limit,
          filter_user_id: userId,
        }),
      },
    );

    if (!matchResponse.ok) {
      return { chunks: [], error: `match_document_chunks: HTTP ${matchResponse.status}` };
    }

    const matches = await matchResponse.json();
    return { chunks: Array.isArray(matches) ? matches : [], error: null };
  } catch (error) {
    return { chunks: [], error: error.message };
  }
}
