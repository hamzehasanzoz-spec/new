import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function jsFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) jsFiles(path, out);
    else if (path.endsWith('.js')) out.push(path);
  }
  return out;
}

test('لا بقايا Vercel: مجلّد api القديم وملفّات الإعداد أُزيلت', () => {
  assert.equal(existsSync(join(root, 'api')), false, 'api/ حُذف لصالح functions/');
  assert.equal(existsSync(join(root, 'vercel.json')), false);
  assert.equal(existsSync(join(repo, 'vercel.json')), false);
  assert.equal(existsSync(join(repo, 'package.json')), false, 'لا package.json مزدوج في الجذر');
});

test('كل حزمة يستوردها كود الخادم مثبّتة — وإلا فشل النشر', () => {
  const deps = new Set([
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ]);
  const missing = [];
  for (const file of [...jsFiles(join(root, 'functions')), ...jsFiles(join(root, 'server'))]) {
    const text = readFileSync(file, 'utf8');
    const patterns = [
      /(?:from|require\()\s*['"]([^'"]+)['"]/g,
      /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
    ];
    for (const re of patterns) {
      let match;
      while ((match = re.exec(text))) {
        const spec = match[1];
        if (spec.startsWith('.') || spec.startsWith('node:')) continue;
        const name = spec.startsWith('@')
          ? spec.split('/').slice(0, 2).join('/')
          : spec.split('/')[0];
        if (!deps.has(name)) missing.push(`${name} ← ${relative(root, file)}`);
      }
    }
  }
  assert.deepEqual(missing, [], `dependencies ناقصة: ${missing.join(' | ')}`);
});

test('البناء يفحص حزم الخادم قبل البناء كي لا يتكرر فشل النشر', () => {
  assert.match(pkg.scripts.build, /check-server-imports/);
  assert.match(pkg.scripts.verify, /check-server-imports/);
  assert.match(pkg.scripts.verify, /npm test/);
  assert.equal(pkg.engines.node, '>=24 <25');
  assert.match(readFileSync(join(root, 'scripts/check-server-imports.mjs'), 'utf8'), /process\.exit\(1\)/);
});

test('لا حزم خادم ثقيلة عادت إلى الحزم (كانت تُبطئ التثبيت بلا فائدة)', () => {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const name of [
    '@langchain/core', '@langchain/langgraph', '@langchain/langgraph-checkpoint-postgres',
    'neo4j-driver', 'js-tiktoken', 'groq-sdk', '@google/generative-ai',
  ]) {
    assert.equal(deps[name], undefined, `${name} ما زال مثبّتاً`);
  }
});

test('دوال Pages الست موجودة وتصدّر معالجاً بالطريقة الصحيحة', () => {
  const expected = {
    langgraph: 'onRequestPost',
    'generate-quiz': 'onRequestPost',
    'ingest-document': 'onRequestPost',
    analytics: 'onRequestPost',
    health: 'onRequestGet',
    'admin-delete-user': 'onRequestPost',
  };
  for (const [name, handler] of Object.entries(expected)) {
    const path = join(root, 'functions/api', `${name}.js`);
    assert.ok(existsSync(path), `missing functions/api/${name}.js`);
    const source = readFileSync(path, 'utf8');
    assert.match(source, new RegExp(`export (async )?function ${handler}`), `${name} لا يصدّر ${handler}`);
  }
});

test('لا مسار ذكاء اصطناعي عام بلا توثيق (chat القديم أُزيل)', () => {
  assert.equal(existsSync(join(root, 'functions/api/chat.js')), false);
  for (const name of ['langgraph', 'generate-quiz', 'ingest-document', 'admin-delete-user']) {
    const source = readFileSync(join(root, 'functions/api', `${name}.js`), 'utf8');
    assert.match(source, /verifyAccessToken/, `${name} يجب أن يتحقق من الجلسة`);
  }
});

test('_routes.json يحصر الدوال في /api/* كي تبقى الملفات الثابتة مجانية وغير محدودة', () => {
  const routes = JSON.parse(readFileSync(join(root, 'public/_routes.json'), 'utf8'));
  assert.equal(routes.version, 1);
  assert.deepEqual(routes.include, ['/api/*']);
  assert.deepEqual(routes.exclude, []);
});

test('_headers يبقي الأصول immutable ويسمح لـ sw.js بنطاق الجذر', () => {
  const headers = readFileSync(join(root, 'public/_headers'), 'utf8');
  assert.match(headers, /\/assets\/\*[\s\S]*?Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headers, /\/fonts\/\*[\s\S]*?immutable/);
  assert.match(headers, /\/content\/subjects\/\*[\s\S]*?immutable/);
  assert.match(headers, /\/content\/manifest\.json[\s\S]*?must-revalidate/);
  assert.match(headers, /\/sw\.js[\s\S]*?must-revalidate/);
  assert.match(headers, /Service-Worker-Allowed: \//);
  assert.match(headers, /\/index\.html[\s\S]*?must-revalidate/);
});

test('wrangler.toml يعلن مشروع Pages ومجلد الإخراج', () => {
  const toml = readFileSync(join(root, 'wrangler.toml'), 'utf8');
  assert.match(toml, /name = "meddy-buddy"/);
  assert.match(toml, /pages_build_output_dir = "dist"/);
  assert.match(toml, /compatibility_date = "\d{4}-\d{2}-\d{2}"/);
});

test('سكربتات الخادم لا تعتمد على Node فقط (Buffer/process) كي تعمل على Workers', () => {
  for (const file of jsFiles(join(root, 'functions'))) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /\bBuffer\./, `${relative(root, file)} يستخدم Buffer`);
    assert.doesNotMatch(source, /process\.env/, `${relative(root, file)} يقرأ process.env`);
  }
  const shared = readFileSync(join(root, 'server/ai.js'), 'utf8');
  assert.doesNotMatch(shared, /\bBuffer\./);
  assert.doesNotMatch(shared, /process\.env/);
});

test('CI والنشر يعملان على Node 24 ويشغّلان الاختبارات والبناء', () => {
  const ci = readFileSync(join(repo, '.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /node-version: 24/);
  assert.match(ci, /check-server-imports/);
  assert.match(ci, /npm test/);
  assert.match(ci, /npm run build/);

  const deploy = readFileSync(join(repo, '.github/workflows/deploy-pages.yml'), 'utf8');
  assert.match(deploy, /node-version: 24/);
  assert.match(deploy, /cloudflare\/wrangler-action/);
  assert.match(deploy, /pages deploy dist --project-name=meddy-buddy/);
  assert.match(deploy, /CLOUDFLARE_API_TOKEN/);
  assert.match(deploy, /npm test/);
});
