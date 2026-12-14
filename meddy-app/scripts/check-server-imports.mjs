// check-server-imports.mjs (سابقاً check-api-imports.mjs) — حارس نشر:
// كل حزمة يستوردها كود الخادم (functions/** و server/**) موجودة في package.json.
//
// سبب الوجود: استيراد `neo4j-driver` غير المثبّت أسقط بناء النشر كله بصمت
// (الدوال تُبنى على الخادم وليس محلياً)، بينما `vite build` المحلي كان ينجح.
// يُشغَّل قبل البناء، فيفشل محلياً وفي CI برسالة واضحة بدل نشر مكسور.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const deps = new Set([
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.devDependencies || {}),
  ...Object.keys(pkg.peerDependencies || {}),
]);

const files = [];
function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (path.endsWith('.js') || path.endsWith('.mjs')) files.push(path);
  }
}

walk(join(root, 'functions'));
walk(join(root, 'server'));

const missing = new Map();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const patterns = [
    /(?:from|require\()\s*['"]([^'"]+)['"]/g,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const re of patterns) {
    let match;
    while ((match = re.exec(text))) {
      const spec = match[1];
      if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:')) continue;
      const name = spec.startsWith('@')
        ? spec.split('/').slice(0, 2).join('/')
        : spec.split('/')[0];
      if (!deps.has(name)) {
        const list = missing.get(name) || [];
        list.push(relative(root, file));
        missing.set(name, list);
      }
    }
  }
}

if (missing.size) {
  console.error('\n✖ حزم مفقودة في package.json ويستوردها كود الخادم (functions/ أو server/):');
  for (const [name, where] of missing) {
    console.error(`  - ${name}  ← ${[...new Set(where)].join(', ')}`);
  }
  console.error('\nأضفها إلى dependencies أو احذف الاستيراد قبل النشر.\n');
  process.exit(1);
}

if (!files.length) {
  console.error('✖ لا ملفات خادم للفحص — تأكد من وجود مجلد functions/.');
  process.exit(1);
}

console.log(`✓ server imports: ${files.length} ملفاً، كل الحزم مثبّتة.`);
