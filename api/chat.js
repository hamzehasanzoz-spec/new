export const config = { runtime: 'edge' };

// ⭐ تحليل قائمة المفاتيح
function parseKeys(envValue) {
  if (!envValue) return [];
  return envValue.split(',').map(k => k.trim()).filter(Boolean);
}

// ⭐ تعليمات منع الهلوسة
const GROUNDING_INSTRUCTIONS = `
تنبيه هام: أنت مساعد ذكاء اصطناعي طبي. يجب أن تعتمد فقط على المقتطفات السياقية المرفقة.
إذا لم تجد الإجابة داخل المقتطفات، يجب أن تقول صراحةً: "أنا آسف، لا أعرف."
لا تستخدم معرفتك العامة أو افتراضاتك الشخصية.
`;

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400, headers: { 'Content-Type': 'application/json' },
    });
  }

  let messages = [];
  if (Array.isArray(body?.messages)) {
    messages = body.messages;
  } else if (body?.prompt) {
    messages = [
      { role: 'system', content: `${body.systemPrompt || ''}\n\n${GROUNDING_INSTRUCTIONS}` },
      { role: 'user', content: body.prompt },
    ];
  } else {
    return new Response(JSON.stringify({ error: 'messages is required' }), {
      status: 400, headers: { 'Content-Type': 'application/json' },
    });
  }

  const groqKeys = parseKeys(process.env.GROQ_API_KEYS);
  const openrouterKey = process.env.OPENROUTER_KEY;
  const errors = [];

  // ═══════════════════════════════════════════
  // 1️⃣ Groq (كل المفاتيح بالتتابع)
  // ═══════════════════════════════════════════
    if (groqKeys.length > 0) {
    const groqModels = [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'openai/gpt-oss-120b',
    ];

    // ⭐ خلط عشوائي للمفاتيح → توزيع 50/50
    const shuffledKeys = [...groqKeys].sort(() => Math.random() - 0.5);

    for (const apiKey of shuffledKeys) {
      for (const model of groqModels) {
        try {
          const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model,
              messages,
              temperature: 0.4,
              max_completion_tokens: 4000,
              stream: true,
            }),
          });

          if (!r.ok) {
            const txt = await r.text().catch(() => '');
            const keyHint = apiKey.slice(-6); // آخر 6 أحرف للتعريف
            errors.push(`groq*${keyHint}/${model}: HTTP ${r.status} ${txt.slice(0, 60)}`);
            continue;
          }

          // نجح
          const keyHint = apiKey.slice(-6);
          return new Response(r.body, {
            status: 200,
            headers: {
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
              'Connection': 'keep-alive',
              'X-Accel-Buffering': 'no',
              'X-Provider': 'groq',
              'X-Model': model,
              'X-Key-Hint': keyHint,
            },
          });
        } catch (err) {
          errors.push(`groq/${model}: ${err.message}`);
        }
      }
    }
  } else {
    errors.push('groq: GROQ_API_KEYS مفقود');
  }

  // ═══════════════════════════════════════════
  // 2️⃣ OpenRouter (احتياطي)
  // ═══════════════════════════════════════════
  if (openrouterKey) {
    const orModels = [
      'nvidia/nemotron-3-super-120b-a12b:free',
      'google/gemma-4-31b-it:free',
    ];

    for (const model of orModels) {
      try {
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openrouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.SITE_URL || 'https://new-theta-five-73.vercel.app',
            'X-Title': 'MEDDY BUDDY',
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.4,
            max_tokens: 4000,
            stream: true,
          }),
        });

        if (!r.ok) {
          const txt = await r.text().catch(() => '');
          errors.push(`or/${model}: HTTP ${r.status} ${txt.slice(0, 60)}`);
          continue;
        }

        return new Response(r.body, {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no',
            'X-Provider': 'openrouter',
            'X-Model': model,
          },
        });
      } catch (err) {
        errors.push(`or/${model}: ${err.message}`);
      }
    }
  }

  return new Response(
    JSON.stringify({ error: 'تعذر الاتصال بجميع المزودين', details: errors }),
    { status: 502, headers: { 'Content-Type': 'application/json' } }
  );
}