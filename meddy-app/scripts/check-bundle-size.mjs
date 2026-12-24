// check-bundle-size.mjs — ميزانية أداء تُفحص بعد البناء، لا بالتقدير.
//
// الحاجة: كل تحسين أداء أُنجز حتى الآن (LazyMotion، Supabase كسول، Rive مؤجّل)
// يمكن أن يتراجع بصمت باستيراد واحد. هذا الحارس يحوّل «الحجم مقبول» إلى رقم
// يفشل البناء إذا تجاوزه أحد.
//
// يُشغَّل: node scripts/check-bundle-size.mjs [dist]
// ويخرج بـ 1 إذا تجاوز شيء الميزانية.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = process.argv[2] || join(root, 'dist');

// الميزانيات بالكيلوبايت بعد gzip (مستوى 9).
// initial = ما يُحمَّل قبل أول تفاعل: entry + modulepreload + CSS.
// totalJs = 830 ليستوعب محرّك PDF الاختياري (pdf.min ≈ 140 KB) الذي لا يُحمَّل
// إلا عند فهرسة ملف PDF؛ التحميل الأول يبقى دون تغيير. الـ worker بصيغة .mjs خارج العدّ.
const BUDGET = {
  initialJs: 140,
  initialCss: 20,
  largestChunk: 150,
  totalJs: 830,
};

// مكتبات ثقيلة يجب ألا تظهر في التحميل الأول أبداً.
const LAZY_ONLY = ['jspdf', 'html2canvas', 'vendor-supabase', 'RiveStage', 'pdf.min'];

function fail(message) {
  console.error(`✖ ${message}`);
  process.exitCode = 1;
}

function gzKB(path) {
  return gzipSync(readFileSync(path), { level: 9 }).length / 1024;
}

function assetPath(ref) {
  return join(dist, ref.replace(/^\//, '').split('?')[0]);
}

function readIndex() {
  try {
    return readFileSync(join(dist, 'index.html'), 'utf8');
  } catch {
    fail(`لا يوجد ${relative(root, join(dist, 'index.html'))} — شغّل البناء أولاً.`);
    return '';
  }
}

const html = readIndex();
if (!html) process.exit(1);

const scripts = [...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]);
const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g)].map((m) => m[1]);
const styles = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"/g)].map((m) => m[1]);

const initialJsRefs = [...new Set([...scripts, ...preloads])];
const initialCssRefs = [...new Set(styles)];

if (!initialJsRefs.length) {
  fail('لم أجد أي سكربت أولي في index.html — هل البناء مكتمل؟');
  process.exit(1);
}

const initialJs = initialJsRefs.reduce((sum, ref) => sum + gzKB(assetPath(ref)), 0);
const initialCss = initialCssRefs.reduce((sum, ref) => sum + gzKB(assetPath(ref)), 0);

// كل حزمة JS في dist/assets، الكسولة منها أيضاً.
let allJs = [];
try {
  allJs = readdirSync(join(dist, 'assets')).filter((name) => name.endsWith('.js'));
} catch {
  fail('لا يوجد مجلد dist/assets.');
}
const sizes = allJs.map((name) => ({ name, kb: gzKB(join(dist, 'assets', name)) }));
const largest = sizes.reduce((max, item) => (item.kb > max.kb ? item : max), { name: '—', kb: 0 });
const totalJs = sizes.reduce((sum, item) => sum + item.kb, 0);

const lines = [
  `  JS أولي:    ${initialJs.toFixed(1)} KB gzip / ${BUDGET.initialJs} KB`,
  `  CSS أولي:   ${initialCss.toFixed(1)} KB gzip / ${BUDGET.initialCss} KB`,
  `  أكبر حزمة:  ${largest.kb.toFixed(1)} KB gzip (${largest.name}) / ${BUDGET.largestChunk} KB`,
  `  إجمالي JS:  ${totalJs.toFixed(1)} KB gzip / ${BUDGET.totalJs} KB (${sizes.length} حزمة)`,
];

if (initialJs > BUDGET.initialJs) {
  fail(`التحميل الأول تجاوز الميزانية: ${initialJs.toFixed(1)} > ${BUDGET.initialJs} KB gzip.`);
  console.error('  الحل المعتاد: استيراد كسول (lazy) للمكوّن أو المكتبة التي أضافت الوزن.');
}
if (initialCss > BUDGET.initialCss) {
  fail(`CSS الأولي تجاوز الميزانية: ${initialCss.toFixed(1)} > ${BUDGET.initialCss} KB gzip.`);
}
for (const ref of initialJsRefs) {
  const kb = gzKB(assetPath(ref));
  if (kb > BUDGET.largestChunk) {
    fail(`حزمة أولية كبيرة: ${ref} = ${kb.toFixed(1)} KB gzip (حد ${BUDGET.largestChunk}).`);
  }
  const banned = LAZY_ONLY.find((name) => ref.includes(name));
  if (banned) {
    fail(`${banned} يجب أن تبقى كسولة، لكنها في التحميل الأول (${ref}).`);
  }
}

if (totalJs > BUDGET.totalJs) {
  fail(`إجمالي JS تجاوز الميزانية: ${totalJs.toFixed(1)} > ${BUDGET.totalJs} KB gzip.`);
}
if (largest.kb > BUDGET.largestChunk) {
  fail(`أكبر حزمة ${largest.name} = ${largest.kb.toFixed(1)} KB gzip (حد ${BUDGET.largestChunk}).`);
}

for (const ref of initialJsRefs) {
  console.log(`  · ${ref}  ${(gzKB(assetPath(ref))).toFixed(1)} KB gzip`);
}

if (process.exitCode === 1) {
  console.error('\nميزانية الأداء: فشل. الأرقام أعلاه من dist/index.html.');
} else {
  console.log('✓ ميزانية الأداء: ضمن الحدود.');
  for (const line of lines) console.log(line);
}
