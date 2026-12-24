// functions/api/chat.js — بثّ رد المساعد الطبي.
// كان يعمل على Vercel Edge، وصار يعمل على Cloudflare Pages دون تغيير في العقد:
// POST { messages: [{role, content}] } أو { prompt, systemPrompt } → text/event-stream.
import {
  GROUNDING_INSTRUCTIONS,
  json,
  methodNotAllowed,
  readJson,
  streamCompletion,
} from '../../server/ai.js';
import { enforceDailyAiBudget, enforceRateLimit } from '../../server/rateLimit.js';

const MAX_MESSAGES = 40;
const MAX_CONTENT = 12000;

function cleanMessages(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-MAX_MESSAGES)
    .map((message) => {
      const role = message?.role;
      const content = typeof message?.content === 'string' ? message.content.slice(0, MAX_CONTENT) : '';
      if (!content) return null;
      const safeRole = role === 'system' || role === 'assistant' ? role : 'user';
      return { role: safeRole, content };
    })
    .filter(Boolean);
}

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body || typeof body !== 'object') {
    return json({ error: 'Invalid JSON' }, 400);
  }

  let messages = cleanMessages(body.messages);
  if (!messages.length && typeof body.prompt === 'string' && body.prompt.trim()) {
    messages = [
      {
        role: 'system',
        content: `${typeof body.systemPrompt === 'string' ? body.systemPrompt : ''}\n\n${GROUNDING_INSTRUCTIONS}`,
      },
      { role: 'user', content: body.prompt.slice(0, MAX_CONTENT) },
    ];
  }

  if (!messages.length) {
    return json({ error: 'messages is required' }, 400);
  }

  // الدردشة متاحة للزائر أيضاً: السقف اليومي المشترك أولاً ثم الحد بالـ IP (بصمة مجهولة).
  const daily = await enforceDailyAiBudget({ env });
  if (daily) return daily;
  const limited = await enforceRateLimit({ request, env, preset: 'chat' });
  if (limited) return limited;

  return streamCompletion({ env, request, messages });
}

export function onRequest() {
  return methodNotAllowed('POST');
}
