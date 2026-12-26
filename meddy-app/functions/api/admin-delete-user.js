// functions/api/admin-delete-user.js — حذف حساب طالب من لوحة الإدارة (حذف كامل).
//
// لماذا دالة خادم بدل حذف صف profiles من العميل؟
//  - حذف صف profiles وحده يترك حساب auth.users حياً ويستطيع تسجيل الدخول مجدداً.
//  - حذف حساب Auth يحتاج مفتاح service role، ولا يجوز أن يصل هذا المفتاح للمتصفح.
//  - الصلاحية تُتحقق من الخادم (profiles.role = admin) وليس من واجهة العميل.
import { bearerToken, envValue, json, methodNotAllowed, readJson } from '../../server/ai.js';
import { verifyAccessToken } from '../../server/auth.js';
import { preflight, withCors } from '../../server/cors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ERRORS = {
  badRequest: 'معرّف الطالب غير صالح.',
  selfDelete: 'لا يمكنك حذف حسابك الحالي من لوحة الإدارة.',
  forbidden: 'هذه العملية متاحة للمدير فقط.',
  adminCheck: 'تعذّر التحقق من صلاحية الإدارة.',
  misconfigured: 'إعداد الخادم غير مكتمل.',
  deleteFailed: 'تعذّر حذف حساب الطالب.',
};

/** يقرأ دور المستخدم من profiles بمفتاح الخدمة. يعيد null عند فشل القراءة. */
async function readRole({ url, serviceKey, userId }) {
  try {
    const response = await fetch(
      `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=role&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      },
    );
    if (!response.ok) return null;
    const rows = await response.json().catch(() => null);
    if (!Array.isArray(rows) || rows.length !== 1) return { role: null };
    return { role: typeof rows[0]?.role === 'string' ? rows[0].role : null };
  } catch {
    return null;
  }
}

async function deleteProfileRow({ url, serviceKey, userId }) {
  try {
    await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
  } catch {
    // الحذف الأساسي تمّ؛ تنظيف الصف احتياط إن لم يوجد قيد cascade.
  }
}

async function handlePost({ request, env }) {
  const body = await readJson(request);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ error: ERRORS.badRequest }, 400);
  }
  const targetId = typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!UUID_RE.test(targetId)) {
    return json({ error: ERRORS.badRequest }, 400);
  }

  const auth = await verifyAccessToken({ env, token: bearerToken(request) });
  if (!auth.ok) return json({ error: auth.error }, auth.status);

  const serviceKey = envValue(env, 'SUPABASE_SERVICE_ROLE_KEY');
  const url = envValue(env, 'SUPABASE_URL', 'VITE_SUPABASE_URL').replace(/\/+$/, '');
  if (!serviceKey || !url) {
    return json({ error: ERRORS.misconfigured }, 503);
  }

  if (auth.user.id === targetId) {
    return json({ error: ERRORS.selfDelete }, 400);
  }

  const role = await readRole({ url, serviceKey, userId: auth.user.id });
  if (!role) return json({ error: ERRORS.adminCheck }, 502);
  if (role.role !== 'admin') {
    return json({ error: ERRORS.forbidden }, 403);
  }

  try {
    const response = await fetch(
      `${url}/auth/v1/admin/users/${encodeURIComponent(targetId)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      },
    );
    // 404 يعني أن حساب Auth محذوف أصلاً؛ نكمل تنظيف الصف ونعدّ العملية ناجحة.
    if (!response.ok && response.status !== 404) {
      return json({ error: ERRORS.deleteFailed }, 502);
    }
  } catch {
    return json({ error: ERRORS.deleteFailed }, 502);
  }

  await deleteProfileRow({ url, serviceKey, userId: targetId });
  return json({ ok: true });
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
