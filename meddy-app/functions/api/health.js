// functions/api/health.js — فحص توفر بسيط بعد كل نشر.
// لا يكشف المزوّدين المضبوطين ولا أي إعداد داخلي أو مفتاح.
import { json, methodNotAllowed } from '../../server/ai.js';

export function onRequestGet() {
  return json({ ok: true, app: 'MEDDY BUDDY' });
}

export function onRequest() {
  return methodNotAllowed('GET');
}
