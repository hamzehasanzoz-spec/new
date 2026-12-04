import { createClient } from '@supabase/supabase-js';

const GROQ_MODEL = 'openai/gpt-oss-20b';

// يقرأ أول متغير بيئة متاح (يدعم الأسماء القديمة والجديدة)
function firstEnv(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.trim()) return value.trim();
  }
  return null;
}

// فك تشفير التوكن محلياً بدون إنترنت
function decodeJWT(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf-8'));
  } catch {
    return null;
  }
}

// التضمين اختياري: إذا ما كان مفتاح Jina موجوداً نكمل بالإجابة العامة
async function getEmbedding(text) {
  const jinaKey = firstEnv('JINA_API_KEY', 'VITE_JINA_API_KEY');
  if (!jinaKey) return null;
  try {
    const r = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jinaKey}` },
      body: JSON.stringify({
        model: 'jina-embeddings-v3',
        input: [text],
        task: 'retrieval.query',
        dimensions: 1024,
      }),
    });
    if (!r.ok) return null;
    const data = await r.json();
    return data.data?.[0]?.embedding || null;
  } catch {
    return null;
  }
}

async function generateAnswer(query, chunks, depth = 'simple') {
  const keys = (firstEnv('GROQ_API_KEYS', 'VITE_GROQ_API_KEYS') || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  // إعدادات مختلفة جذرياً لكل مستوى عمق
  const depthConfig = {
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
  }[depth] || { maxTokens: 220, instruction: 'أجب بإيجاز.' };

  const formatRule =
    '\n\nقواعد التنسيق المهمة: نظّم إجابتك بفقرات منفصلة. ضع سطراً فارغاً قبل كل فكرة أو نقطة جديدة. لا تكتب كل النص في سطر واحد. استخدم نقاطاً قصيرة عند تعداد الأفكار. لا تستخدم أي رموز markdown مثل ** أو ## أو * .';

  const depthInstruction = '\n\n' + depthConfig.instruction + formatRule;

  if (keys.length === 0) {
    throw new Error('مفتاح الذكاء الاصطناعي GROQ_API_KEYS غير مضبوط على الخادم.');
  }

  const contextText = chunks?.length
    ? chunks.map((c) => c.content).join('\n\n')
    : '';

  const systemPrompt = contextText
    ? `أنت مساعد طبي ذكي. أجب بناءً على ملفات الطالب أولاً، ثم أكمل من معرفتك الطبية إن لزم.\n\nالنصوص:\n${contextText}\n\n${depthInstruction}`
    : 'أنت مساعد طبي ذكي وشامل. أجب على سؤال الطالب بأسلوب أكاديمي دقيق وواضح.\n\n' + depthInstruction;

  const errors = [];
  for (const apiKey of keys) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: query },
          ],
          temperature: 0.4,
          max_tokens: depthConfig.maxTokens,
        }),
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        errors.push(`HTTP ${res.status}: ${txt.slice(0, 80)}`);
        continue;
      }

      const data = await res.json();
      const answer = data.choices?.[0]?.message?.content;
      if (answer) return answer;
    } catch (err) {
      errors.push(err.message);
    }
  }

  throw new Error(`تعذّر توليد الرد. التفاصيل: ${errors.slice(0, 2).join(' | ') || 'لا تفاصيل'}`);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { query, accessToken } = req.body || {};
    if (!query) return res.status(400).json({ error: 'الرسالة فارغة' });
    if (!accessToken) {
      return res.status(401).json({ error: 'سجّل الدخول أولاً لإرسال الرسائل' });
    }

    const payload = decodeJWT(accessToken);
    const userId = payload?.sub;
    if (!userId) {
      return res.status(401).json({ error: 'توكن غير صالح أو منتهي — سجّل الدخول من جديد' });
    }

    let chunks = [];
    let dbError = null;

    const supabaseUrl = firstEnv('VITE_SUPABASE_URL', 'SUPABASE_URL');
    const supabaseAnonKey = firstEnv('VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');
    const embedding = await getEmbedding(query);

    if (supabaseUrl && supabaseAnonKey && embedding) {
      try {
        const supabase = createClient(supabaseUrl, supabaseAnonKey);
        const { data, error } = await supabase.rpc('match_document_chunks', {
          query_embedding: embedding,
          match_threshold: 0.0,
          match_count: 5,
          filter_user_id: userId,
        });
        if (error) dbError = error.message;
        else chunks = data || [];
      } catch (err) {
        dbError = err.message;
      }
    }

    const finalAnswer = await generateAnswer(query, chunks, req.body?.depth === 'medium' || req.body?.depth === 'deep' ? req.body.depth : 'simple');

    return res.status(200).json({
      success: true,
      finalAnswer,
      debugInfo: { userId, chunksFound: chunks.length, dbError },
    });
  } catch (err) {
    console.error('Pipeline Error:', err);
    return res.status(500).json({ error: err.message || 'حدث خطأ غير متوقع' });
  }
}
