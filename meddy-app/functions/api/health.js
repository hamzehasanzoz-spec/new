// functions/api/health.js — فحص توفر بسيط بعد كل نشر.
// لا يكشف المزوّدين المضبوطين ولا أي إعداد داخلي أو مفتاح.
import { json, methodNotAllowed } from '../../server/ai.js';
import { preflight, withCors } from '../../server/cors.js';

export function onRequestGet({ request, env } = {}) {
  return withCors(json({ ok: true, app: 'MEDDY BUDDY' }), request, env);
}

export function onRequestOptions({ request, env } = {}) {
  return preflight(request, env);
}

export function onRequest() {
  return methodNotAllowed('GET');
}
