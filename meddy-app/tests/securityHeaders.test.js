import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

function headerBlock(raw, path) {
  const start = raw.indexOf(`${path}\n`);
  assert.ok(start >= 0, `قاعدة مفقودة: ${path}`);
  return raw.slice(start, raw.indexOf('\n\n', start) + 1);
}

function cspDirectives(csp) {
  const map = {};
  for (const part of csp.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...values] = trimmed.split(/\s+/);
    map[name] = values.join(' ');
  }
  return map;
}

const headers = read('public/_headers');
const globalRule = headerBlock(headers, '/*');

test('رؤوس الأمان الأساسية مطبّقة على كل المسارات', () => {
  assert.match(globalRule, /X-Content-Type-Options: nosniff/);
  assert.match(globalRule, /Referrer-Policy: strict-origin-when-cross-origin/);
  assert.match(globalRule, /X-Frame-Options: DENY/);
  assert.match(globalRule, /Strict-Transport-Security: max-age=\d+; includeSubDomains/);
  assert.match(globalRule, /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)/);
  assert.match(globalRule, /Cross-Origin-Opener-Policy: same-origin/);
});

test('سياسة CSP تمنع التضمين والكود الغريب وتسمح فقط بما يحتاجه التطبيق', () => {
  const match = globalRule.match(/Content-Security-Policy: ([^\n]+)/);
  assert.ok(match, 'CSP موجودة');
  const csp = match[1];
  const d = cspDirectives(csp);

  assert.equal(d['default-src'], "'self'");
  assert.equal(d['object-src'], "'none'");
  assert.equal(d['base-uri'], "'self'");
  assert.equal(d['form-action'], "'self'");
  assert.equal(d['frame-ancestors'], "'none'");
  assert.match(d['font-src'], /'self'/);
  assert.match(d['manifest-src'] || '', /'self'/);
  assert.match(d['script-src'], /'self'/);
  assert.match(d['script-src'], /'wasm-unsafe-eval'/, 'Rive WASM يحتاج wasm-unsafe-eval');
  assert.equal(d['script-src'].includes("'unsafe-inline'"), false, 'لا سكربتات مضمّنة بلا بصمة');
  assert.equal(d['script-src'].includes("'unsafe-eval'"), false, 'لا eval عام');
  assert.match(d['style-src'], /'self'/);
  assert.match(d['style-src'], /'unsafe-inline'/, 'أنماط React/Framer المضمّنة');
  assert.match(d['img-src'], /'self'/);
  assert.match(d['img-src'], /data:/);
  assert.match(d['img-src'], /blob:/);
  assert.match(d['connect-src'], /'self'/);
  assert.match(d['connect-src'], /https:\/\/\*\.supabase\.co/);
  assert.match(d['connect-src'], /wss:\/\/\*\.supabase\.co/);
  assert.match(d['worker-src'], /'self'/);
  assert.match(csp, /upgrade-insecure-requests/);
  assert.equal(d['frame-src'], "'self' blob:", 'html2canvas قد يستخدم إطار blob محلي');
});

test('بصمة السكربت المضمّن في index.html تطابق CSP', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, 'سكربت مضمّن واحد فقط (تهيئة السمة وتقليل الحركة)');
  // البناء والنشر يجريان على Linux (LF)؛ نطبّع نهايات الأسطر كي ينجح الفحص على Windows أيضاً.
  const source = scripts[0][1].replace(/\r\n/g, '\n');
  const hash = `'sha256-${createHash('sha256').update(source, 'utf8').digest('base64')}'`;
  const match = globalRule.match(/Content-Security-Policy: ([^\n]+)/);
  assert.ok(
    match[1].includes(hash),
    `حدّث بصمة CSP في public/_headers إلى ${hash} (تغيّر السكربت المضمّن في index.html)`,
  );
});

test('ردود API تحمل nosniff ولا تُخزَّن', () => {
  const ai = read('server/ai.js');
  assert.match(ai, /'X-Content-Type-Options': 'nosniff'/);
  assert.match(ai, /'Cache-Control': 'no-store'/);
  const langgraph = read('functions/api/langgraph.js');
  assert.match(langgraph, /'X-Content-Type-Options': 'nosniff'/);
});
