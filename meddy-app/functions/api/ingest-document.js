// functions/api/ingest-document.js — فهرسة ملف نصي للطالب في RAG (PDF يُستخرج في المتصفح).
// POST مع Authorization: Bearer <supabase access token>
// وجسم: { filename, title?, mimeType?, sizeBytes?, text }
// → { success: true, documentId, chunks }
import { bearerToken, json, methodNotAllowed } from '../../server/ai.js';
import { verifyAccessToken } from '../../server/auth.js';
import { preflight, withCors } from '../../server/cors.js';
import {
  ingestDocument,
  normalizeIngestPayload,
  readLimitedJson,
} from '../../server/ingest.js';
import { enforceDailyAiBudget, enforceRateLimit } from '../../server/rateLimit.js';

async function handlePost({ request, env }) {
  const token = bearerToken(request);
  if (!token) return json({ error: 'Authorization مفقود' }, 401);
  const auth = await verifyAccessToken({ env, token });
  if (!auth.ok) return json({ error: auth.error }, auth.status);
  const userId = auth.user.id;

  const read = await readLimitedJson(request);
  if (!read.ok) return json({ error: read.error }, read.status);
  const normalized = normalizeIngestPayload(read.body);
  if (!normalized.ok) return json({ error: normalized.error }, normalized.status);

  // الفهرسة تستهلك خدمة مدفوعة: السقف اليومي المشترك ثم حدّ المستخدم قبل أي اتصال.
  const daily = await enforceDailyAiBudget({ env });
  if (daily) return daily;
  const limited = await enforceRateLimit({
    request, env, userId, preset: 'ingest',
  });
  if (limited) return limited;

  const result = await ingestDocument({
    env,
    userId,
    accessToken: token,
    payload: normalized.value,
  });
  if (!result.ok) return json({ error: result.error }, result.status);
  return json({
    success: true,
    documentId: result.documentId,
    chunks: result.chunks,
  });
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
