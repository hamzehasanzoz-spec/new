import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

const SRC = walkSources(join(root, 'src')).map((file) => ({
  rel: file.slice(root.length + 1).replace(/\\/g, '/'),
  text: safeRead(file),
}));
const SERVER_FILES = [
  'server/ai.js',
  'server/auth.js',
  'server/ingest.js',
  'server/analyticsPayload.js',
  'server/rateLimit.js',
  'functions/api/langgraph.js',
  'functions/api/generate-quiz.js',
  'functions/api/analytics.js',
  'functions/api/ingest-document.js',
  'functions/api/health.js',
  'functions/api/admin-delete-user.js',
];

test('لا قراءة لكائن import.meta.env كاملاً (يُسرّب كل أسماء VITE_ إلى الحزمة)', () => {
  const offenders = [];
  for (const { rel, text } of SRC) {
    const code = text.replace(/\/\/.*$/gm, '');
    if (/\bimport\.meta\.env(?!\.[A-Z0-9_])/.test(code)) offenders.push(rel);
  }
  assert.deepEqual(offenders, [], 'استخدم import.meta.env.VITE_X مباشرة داخل try/catch');
});

test('لا أسماء مفاتيح ذكاء اصطناعي سرية بصيغة VITE_ في العميل أو الخادم', () => {
  const forbidden = /VITE_(?:GROQ_API_KEYS|OPENROUTER_KEY|JINA_API_KEY|SUPABASE_SERVICE_ROLE_KEY)/;
  const offenders = [];
  for (const { rel, text } of SRC) {
    if (forbidden.test(text)) offenders.push(`src/${rel}`);
  }
  for (const rel of SERVER_FILES) {
    if (forbidden.test(read(rel))) offenders.push(rel);
  }
  assert.deepEqual(offenders, []);
  const example = read('.env.example');
  assert.equal(forbidden.test(example), false, '.env.example لا يعرّف مفاتيح سرية بصيغة VITE_');
  assert.match(example, /VITE_PUSH_ENABLED=false/);
});

test('لا تسريب لأجزاء المفاتيح أو تفاصيل المزوّد في الاستجابات', () => {
  const ai = read('server/ai.js');
  assert.equal(/X-Key-Hint/.test(ai), false);
  assert.equal(/apiKey\.slice/.test(ai), false);
  assert.equal(/errors\.slice\(0, 2\)\.join/.test(ai), false);
  assert.equal(/details: errors/.test(ai), false);

  for (const rel of ['functions/api/langgraph.js', 'functions/api/generate-quiz.js']) {
    const src = read(rel);
    assert.equal(/details:\s/.test(src), false, `${rel} لا يعيد details`);
    assert.equal(/error\.message\s*\|\|/.test(src), false, `${rel} لا يعيد نص الاستثناء الخام`);
    const debug = src.match(/debugInfo:\s*\{[\s\S]*?\}/);
    if (debug) {
      assert.equal(/\buserId\b/.test(debug[0]), false, `${rel} لا يكشف userId`);
      assert.equal(/\bdbError\b/.test(debug[0]), false, `${rel} لا يكشف dbError`);
    }
  }
});

test('health لا يكشف المزوّدين أو الإعدادات الداخلية', () => {
  const src = read('functions/api/health.js');
  assert.equal(/providers|rateLimit|jina|groq|openrouter/i.test(src.replace(/\/\/.*$/gm, '')), false);
  assert.match(src, /return withCors\(json\(\{ ok: true, app: 'MEDDY BUDDY' \}\), request, env\)/);
});

test('analytics محصّن: حدّ معدل، حجم بالبايت، وقت من الخادم، وsid صالح', () => {
  const endpoint = read('functions/api/analytics.js');
  assert.match(endpoint, /enforceRateLimit\(/);
  assert.match(endpoint, /request\.arrayBuffer\(\)/);
  assert.match(endpoint, /buffer\.byteLength > MAX_BODY/);
  assert.match(endpoint, /cleanSessionId|cleanAnalyticsRow\(body\)/);
  const payload = read('server/analyticsPayload.js');
  assert.match(payload, /MAX_EVENT_SKEW_MS/);
  assert.match(payload, /SESSION_ID_RE/);
  assert.match(payload, /PATH_RE/);
});

test('كلمة المرور 8 أحرف على الأقل في المصدر والواجهات', () => {
  assert.match(read('src/lib/passwords.js'), /export const MIN_PASSWORD = 8;/);
  for (const rel of [
    'src/features/app/AuthScreen.jsx',
    'src/components/Waitlist.jsx',
    'src/features/profile/ProfileSettings.jsx',
    'src/components/PasswordRecovery.jsx',
  ]) {
    const src = read(rel);
    assert.match(src, /MIN_PASSWORD/, `${rel} يستخدم الثابت الموحّد`);
    assert.equal(/6 أحرف/.test(src), false, `${rel} لا يذكر 6 أحرف`);
  }
  assert.match(read('src/lib/authErrors.js'), /8 أحرف/);
});

test('حذف الطالب من الإدارة يمرّ بدالة الخادم المحمية لا بحذف profiles مباشرة', () => {
  const hook = read('src/features/admin/useAdminData.js');
  assert.match(hook, /fetch\(apiUrl\('\/api\/admin-delete-user'\)/);
  assert.match(hook, /Authorization: `Bearer \$\{token\}`/);
  assert.equal(/from\('profiles'\)\.delete/.test(hook), false);

  const endpoint = read('functions/api/admin-delete-user.js');
  assert.match(endpoint, /verifyAccessToken/);
  assert.match(endpoint, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(endpoint, /role !== 'admin'/);
  assert.match(endpoint, /\/auth\/v1\/admin\/users\//);
  assert.match(endpoint, /auth\.user\.id === targetId/);
});

test('service worker لا يخزّن استجابة تنقل فاشلة', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /if \(res && res\.ok\) cachePut\(req, res\.clone\(\)\)/);
  assert.match(sw, /const VERSION = 'v7'/);
});

test('Supabase لا يطبع الرابط أو أسرار الإعداد في console', () => {
  const src = read('src/lib/supabase.js');
  assert.equal(/console\.(log|error|warn|info)\(/.test(src), false);
});

test('تصدير PDF يهرّب كل الحقول النصية القادمة من البيانات', () => {
  const src = read('src/lib/pdfExport.js');
  assert.match(src, /escapeHTML\(s\)/);
  assert.match(src, /escapeHTML\(item\.subject \|\| ''\)/);
  assert.match(src, /escapeHTML\(item\.topic\)/);
  assert.match(src, /escapeHTML\(title \|\|/);
});

test('Web Push معطّل افتراضياً في الواجهة والعرض', () => {
  assert.match(read('src/lib/push.js'), /import\.meta\.env\.VITE_PUSH_ENABLED === 'true'/);
  assert.match(read('src/components/ReminderPrompt.jsx'), /!isPushDeliveryEnabled\(\)/);
  assert.match(read('src/lib/push.js'), /isPushDeliveryEnabled\(deliveryEnabled\)/);
});
