// functions/api/health.js — فحص سريع بعد كل نشر: هل الدوال حيّة وهل وصلت الإعدادات؟
// لا يكشف أي مفتاح: يعيد أسماء المتغيرات المضبوطة فقط.
import { envValue, json, methodNotAllowed } from '../../server/ai.js';

export function onRequestGet({ env }) {
  const providers = [];
  if (envValue(env, 'GROQ_API_KEYS', 'VITE_GROQ_API_KEYS')) providers.push('groq');
  if (envValue(env, 'OPENROUTER_KEY', 'VITE_OPENROUTER_KEY')) providers.push('openrouter');
  if (envValue(env, 'JINA_API_KEY', 'VITE_JINA_API_KEY')) providers.push('jina');

  return json({
    ok: true,
    app: 'MEDDY BUDDY',
    providers,
    supabase: Boolean(envValue(env, 'VITE_SUPABASE_URL', 'SUPABASE_URL')),
    analytics: Boolean(envValue(env, 'SUPABASE_SERVICE_ROLE_KEY')),
    rateLimit: env?.RATE_LIMIT ? 'kv' : 'memory',
  });
}

export function onRequest() {
  return methodNotAllowed('GET');
}
