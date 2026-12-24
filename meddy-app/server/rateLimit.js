// rateLimit.js — حدّ طلبات على مسارات الذكاء الاصطناعي قبل أن تصبح فاتورة.
//
// المنطق نافذة ثابتة: مفتاح + نافذة زمنية = عدّاد. لا يُخزَّن شيء عن الطالب
// عدا عدّاد مجهول؛ معرّف المستخدم أو بصمة IP (SHA-256) فقط.
//
// الخلفية:
//  - إن وُجد ربط KV باسم RATE_LIMIT في مشروع Pages، فالعدّ مشترك بين كل النسخ.
//  - بدونه يعمل العدّ داخل نسخة الدالة الحالية (أفضل جهد) ثم يُصفَّر مع النسخة.
//  - أي خطأ في KV لا يمنع الطالب (fail-open): الحد أمان تكلفة لا بوابة دخول.
import { json } from './ai.js';

/** حدود واقعية: التوليد أغلى من الدردشة، والمدرب متوسط. المسارات كلها موثّقة. */
export const RATE_PRESETS = {
  coach: { limit: 20, windowSec: 600, label: 'المدرّب' },
  quiz: { limit: 8, windowSec: 900, label: 'توليد الأسئلة' },
  ingest: { limit: 10, windowSec: 3600, label: 'فهرسة الملفات' },
};

/** سقف التكلفة اليومي المشترك لكل مسارات الذكاء الاصطناعي (نافذة UTC). */
export const DAILY_AI_WINDOW_SEC = 86400;
export const DEFAULT_AI_DAILY_LIMIT = 500;

const memory = new Map();
const MEMORY_CAP = 2000;

function pruneMemory(nowMs) {
  if (memory.size < MEMORY_CAP) return;
  for (const [key, entry] of memory) {
    if (entry.resetAt <= nowMs) memory.delete(key);
  }
  // إن بقيت ممتلئة، احذف الأقدم إدراجاً.
  while (memory.size >= MEMORY_CAP) {
    memory.delete(memory.keys().next().value);
  }
}

function memoryHit(key, limit, resetAt, nowMs) {
  pruneMemory(nowMs);
  const entry = memory.get(key);
  const count = entry && entry.resetAt === resetAt ? entry.count : 0;
  const next = count + 1;
  memory.set(key, { count: next, resetAt });
  return { allowed: next <= limit, count: next };
}

async function digest(value) {
  if (globalThis.crypto?.subtle) {
    try {
      const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
      return [...new Uint8Array(buffer).slice(0, 8)]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // يكمل إلى البصمة الاحتياطية
    }
  }
  let hash = 0x811c9dc5;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16);
}

/** هوية الحد: المستخدم إن وُجد، وإلا بصمة عنوان الاتصال (لا يُخزَّن العنوان نفسه). */
export async function rateLimitIdentity(request, userId) {
  if (userId) return `u:${userId}`;
  const ip = request?.headers?.get('cf-connecting-ip')
    || (request?.headers?.get('x-forwarded-for') || '').split(',')[0].trim();
  if (!ip) return 'anon';
  return `ip:${await digest(ip)}`;
}

/**
 * فحص واحد. يعيد دائماً نتيجة، ولا يرمي.
 * now قابل للحقن في الاختبارات.
 */
export async function checkRateLimit({
  env, key, limit, windowSec, now = Date.now(),
}) {
  const sizeMs = windowSec * 1000;
  const bucket = Math.floor(now / sizeMs);
  const resetAt = (bucket + 1) * sizeMs;
  const retryAfter = Math.max(1, Math.ceil((resetAt - now) / 1000));
  const storageKey = `${key}:${bucket}`;

  const kv = env?.RATE_LIMIT;
  if (kv && typeof kv.get === 'function' && typeof kv.put === 'function') {
    try {
      const current = Number(await kv.get(storageKey)) || 0;
      const next = current + 1;
      if (next <= limit) {
        await kv.put(storageKey, String(next), { expirationTtl: windowSec + 60 });
      }
      return {
        allowed: next <= limit,
        count: next,
        limit,
        remaining: Math.max(0, limit - next),
        retryAfter,
        resetAt,
        backend: 'kv',
      };
    } catch {
      // KV غير متاح: نكمل بالذاكرة بدل منع الطالب.
    }
  }

  const { allowed, count } = memoryHit(storageKey, limit, resetAt, now);
  return {
    allowed,
    count,
    limit,
    remaining: Math.max(0, limit - count),
    retryAfter,
    resetAt,
    backend: 'memory',
  };
}

/** استجابة 429 موحّدة مع ترويسات واضحة للعميل. */
export function rateLimitedResponse(result, message = 'الطلبات كثيرة الآن. انتظر قليلاً ثم أعد المحاولة.') {
  return json(
    {
      error: message,
      retryAfter: result.retryAfter,
    },
    429,
    {
      'Retry-After': String(result.retryAfter),
      'X-RateLimit-Limit': String(result.limit),
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
    },
  );
}

/**
 * البوابة التي تستدعيها الدوال: null إن سُمح بالطلب، أو Response 429.
 * preset اسم من RATE_PRESETS أو { limit, windowSec } مخصّص.
 */
export async function enforceRateLimit({
  request, env, userId, preset, now = Date.now(),
}) {
  const config = typeof preset === 'string' ? RATE_PRESETS[preset] : preset;
  if (!config || !Number.isFinite(config.limit) || !Number.isFinite(config.windowSec)) return null;

  const key = await rateLimitIdentity(request, userId);
  const result = await checkRateLimit({
    env,
    key,
    limit: config.limit,
    windowSec: config.windowSec,
    now,
  });

  return result.allowed ? null : rateLimitedResponse(result);
}

/** حدّ التكلفة اليومي المشترك: يقرأ AI_DAILY_LIMIT أو يعود إلى الافتراضي. */
export function dailyAiLimit(env) {
  const parsed = Number(env?.AI_DAILY_LIMIT);
  if (Number.isFinite(parsed) && parsed >= 1) return Math.floor(parsed);
  return DEFAULT_AI_DAILY_LIMIT;
}

/**
 * بوابة السقف اليومي المشترك بين كل المستخدمين ومسارات الذكاء الاصطناعي.
 * null إن سمح الطلب، أو Response 429 عند بلوغ السقف اليومي.
 */
export async function enforceDailyAiBudget({ env, now = Date.now() }) {
  const result = await checkRateLimit({
    env,
    key: 'global:ai',
    limit: dailyAiLimit(env),
    windowSec: DAILY_AI_WINDOW_SEC,
    now,
  });
  if (result.allowed) return null;
  return rateLimitedResponse(
    result,
    'بلغ التطبيق حدّه اليومي لطلبات الذكاء الاصطناعي. جرّب مجدداً غداً.',
  );
}

/** للاختبارات فقط: تصفير عدّادات الذاكرة. */
export function resetRateLimits() {
  memory.clear();
}
