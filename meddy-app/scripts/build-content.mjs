#!/usr/bin/env node
// build-content.mjs — يبني حزم المحتوى الذكية:
//   bundle/ : كل نصوص الأسئلة مقسّمة حسب المادة/الوحدة + manifest أساسي (يُضمَّن في التطبيق).
//   remote/ : الوسائط (صور/PDF/كتب) + manifest الوسائط (يُرفع إلى R2).
//
// أمثلة:
//   node scripts/build-content.mjs
//   node scripts/build-content.mjs --media-src=library-media --text-limit-mb=100
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateQuestion } from '../src/content/schema.js';
import {
  DEFAULT_TEXT_LIMIT_BYTES,
  assertTextBudget,
  buildCoreBundle,
  buildMediaManifest,
  mediaKindFromPath,
  sanitizeRelativePath,
  sha256Hex,
} from './content-bundles.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sanitizeId(id) {
  const value = String(id ?? '').trim();
  if (!value || value === '.' || value === '..' || /[\\/:*?"<>|\u0000-\u001F]/.test(value)) {
    throw new Error(`subjectId غير صالح: ${JSON.stringify(id)}`);
  }
  return value;
}

function isInside(baseDir, target) {
  const base = path.resolve(baseDir) + path.sep;
  const abs = path.resolve(target);
  return abs === path.resolve(baseDir) || abs.startsWith(base);
}

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

async function collectQuestionFiles(srcDir, manifest) {
  const entries = [];
  if (manifest?.subjects && typeof manifest.subjects === 'object' && manifest.kind !== 'core') {
    for (const [subjectId, meta] of Object.entries(manifest.subjects)) {
      if (meta?.file && typeof meta.file === 'string') {
        entries.push({ subjectId, file: meta.file });
      }
    }
  }
  if (entries.length) return entries;

  // fallback: فحص public/content/subjects مباشرة
  const dir = path.join(srcDir, 'subjects');
  let names = [];
  try {
    names = (await fs.readdir(dir)).filter((name) => name.endsWith('.json')).sort();
  } catch {
    names = [];
  }
  return names.map((name) => ({
    subjectId: name.replace(/\.json$/, ''),
    file: `subjects/${name}`,
  }));
}

export async function loadQuestionSubjects(srcDir, logger = console) {
  const manifest = await readJson(path.join(srcDir, 'manifest.json'));
  const entries = await collectQuestionFiles(srcDir, manifest);
  const subjects = new Map();
  let invalid = 0;

  for (const entry of entries) {
    const file = path.resolve(srcDir, entry.file);
    if (!isInside(srcDir, file)) {
      logger.warn(`تخطّي ملف خارج مجلد المحتوى: ${entry.file}`);
      continue;
    }
    const data = await readJson(file);
    if (!data) continue;
    const list = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : []);
    const subjectId = sanitizeId(
      (!Array.isArray(data) && data.subjectId) || entry.subjectId || path.basename(file, '.json'),
    );
    const bucket = subjects.get(subjectId) || [];
    for (const raw of list) {
      const result = validateQuestion(raw);
      if (result.ok) {
        bucket.push({ ...result.question, subjectId });
      } else {
        invalid += 1;
      }
    }
    subjects.set(subjectId, bucket);
  }
  return { subjects, invalid };
}

async function walkFiles(dir, base = dir, out = []) {
  let entries = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkFiles(abs, base, out);
    } else if (entry.isFile()) {
      const rel = path.relative(base, abs).split(path.sep).join('/');
      out.push({ abs, rel });
    }
  }
  return out;
}

export async function loadMediaSources(srcDir, logger = console) {
  const subjects = new Map();
  const copies = [];
  const meta = await readJson(path.join(srcDir, 'media-meta.json'));
  const files = (await walkFiles(srcDir))
    .filter(({ rel }) => rel !== 'media-meta.json')
    .sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));

  let skipped = 0;
  for (const { abs, rel } of files) {
    let segments;
    try {
      segments = sanitizeRelativePath(rel);
    } catch {
      skipped += 1;
      continue;
    }
    // البنية المطلوبة: <subjectId>/<مسار الملف داخل المادة>
    if (segments.length < 2) {
      skipped += 1;
      logger.warn(`تخطّي ملف وسائط بلا مجلد مادة: ${rel}`);
      continue;
    }
    const subjectId = sanitizeId(segments[0]);
    const inner = segments.slice(1);
    const innerPath = inner.join('/');
    const buffer = await fs.readFile(abs);
    const sha256 = sha256Hex(buffer);
    const override = meta?.files?.[`${subjectId}/${innerPath}`] || {};
    const bucket = subjects.get(subjectId) || [];
    bucket.push({
      relPath: innerPath,
      title: String(override.title || path.basename(innerPath)),
      kind: override.kind || mediaKindFromPath(innerPath),
      bytes: buffer.length,
      sha256,
    });
    subjects.set(subjectId, bucket);
    copies.push({
      from: abs,
      to: path.join('media', subjectId, ...inner),
    });
  }
  return { subjects, copies, skipped };
}

async function safeCleanDir(dir) {
  const resolved = path.resolve(dir);
  if (resolved === path.resolve(ROOT) || resolved === path.parse(resolved).root) {
    throw new Error(`رفض تنظيف مجلد غير آمن: ${resolved}`);
  }
  await fs.rm(resolved, { recursive: true, force: true });
}

export async function buildContent({
  questionsSrc = path.join(ROOT, 'public', 'content'),
  bundleOut = path.join(ROOT, 'public', 'content', 'bundle'),
  mediaSrc = path.join(ROOT, 'library-media'),
  remoteOut = path.join(ROOT, 'content-dist', 'remote'),
  textLimitBytes = DEFAULT_TEXT_LIMIT_BYTES,
  generatedAt = new Date().toISOString(),
  logger = console,
} = {}) {
  const qSrc = path.resolve(questionsSrc);
  const mSrc = path.resolve(mediaSrc);
  const bundleDir = path.resolve(bundleOut);
  const remoteDir = path.resolve(remoteOut);

  if (isInside(bundleDir, qSrc)) {
    throw new Error('مجلد bundle-out لا يمكن أن يحتوي مجلد الأسئلة (سيُحذف عند التنظيف)');
  }
  if (isInside(remoteDir, mSrc)) {
    throw new Error('مجلد remote-out لا يمكن أن يحتوي مجلد الوسائط المصدرية');
  }

  const { subjects: questions, invalid } = await loadQuestionSubjects(qSrc, logger);
  const bundle = buildCoreBundle(questions, { generatedAt, limitBytes: textLimitBytes });

  // تقرير الحجم قبل كتابة أي ملف — لا نتجاوز الحد بصمت.
  const gzipBytes = zlib.gzipSync(Buffer.from(bundle.manifestJson), { level: 9 }).length
    + [...bundle.files.values()].reduce(
      (sum, text) => sum + zlib.gzipSync(Buffer.from(text), { level: 9 }).length,
      0,
    );
  const report = {
    ...bundle.report,
    invalidQuestions: invalid,
    gzipBytes,
    bundleOut: bundleDir,
  };
  logger.log(
    `حزمة النصوص: ${report.subjects} مادة، ${report.units} وحدة، ${report.questions} سؤال`
    + `${invalid ? ` (تم تخطّي ${invalid} سؤالاً غير صالح)` : ''}`,
  );
  logger.log(
    `حجم النص الخام: ${(report.textBytes / (1024 * 1024)).toFixed(2)} MB `
    + `(gzip ${(gzipBytes / (1024 * 1024)).toFixed(2)} MB) — `
    + `الحد ${(textLimitBytes / (1024 * 1024)).toFixed(2)} MB`,
  );
  assertTextBudget(report, textLimitBytes);

  const media = await loadMediaSources(mSrc, logger);
  const mediaBundle = buildMediaManifest(media.subjects, { generatedAt });

  await safeCleanDir(bundleDir);
  await fs.mkdir(bundleDir, { recursive: true });
  await fs.writeFile(path.join(bundleDir, 'manifest.json'), bundle.manifestJson, 'utf8');
  for (const [rel, body] of bundle.files) {
    const target = path.join(bundleDir, rel);
    if (!isInside(bundleDir, target)) throw new Error(`مسار وحدة غير آمن: ${rel}`);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, body, 'utf8');
  }

  await safeCleanDir(remoteDir);
  await fs.mkdir(remoteDir, { recursive: true });
  await fs.writeFile(path.join(remoteDir, 'manifest.json'), mediaBundle.manifestJson, 'utf8');
  for (const copy of media.copies) {
    const target = path.join(remoteDir, copy.to);
    if (!isInside(remoteDir, target)) throw new Error(`مسار وسائط غير آمن: ${copy.to}`);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(copy.from, target);
  }

  logger.log(
    `وسائط R2: ${mediaBundle.report.subjects} مادة، ${mediaBundle.report.files} ملف، `
    + `${(mediaBundle.report.bytes / (1024 * 1024)).toFixed(2)} MB`
    + `${media.skipped ? ` (تم تخطّي ${media.skipped} ملف)` : ''}`,
  );
  logger.log(`bundle: ${path.relative(ROOT, bundleDir) || bundleDir}`);
  logger.log(`remote: ${path.relative(ROOT, remoteDir) || remoteDir}`);

  return {
    bundle: bundle.report,
    media: mediaBundle.report,
    manifest: bundle.manifest,
    mediaManifest: mediaBundle.manifest,
    outputs: { bundleOut: bundleDir, remoteOut: remoteDir },
  };
}

function parseArgs(argv) {
  const options = {};
  for (const arg of argv) {
    if (!arg.startsWith('--')) continue;
    const eq = arg.indexOf('=');
    const key = (eq >= 0 ? arg.slice(2, eq) : arg.slice(2)).trim();
    const value = eq >= 0 ? arg.slice(eq + 1) : 'true';
    options[key] = value;
  }
  return options;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const limitMb = Number(args['text-limit-mb']);
  const textLimitBytes = Number.isFinite(limitMb) && limitMb > 0
    ? Math.round(limitMb * 1024 * 1024)
    : DEFAULT_TEXT_LIMIT_BYTES;
  const generatedAt = args['generated-at'] || new Date().toISOString();
  const resolveOpt = (key, fallback) => (args[key] ? path.resolve(process.cwd(), args[key]) : fallback);

  try {
    await buildContent({
      questionsSrc: resolveOpt('questions-src', path.join(ROOT, 'public', 'content')),
      bundleOut: resolveOpt('bundle-out', path.join(ROOT, 'public', 'content', 'bundle')),
      mediaSrc: resolveOpt('media-src', path.join(ROOT, 'library-media')),
      remoteOut: resolveOpt('remote-out', path.join(ROOT, 'content-dist', 'remote')),
      textLimitBytes,
      generatedAt,
      logger: console,
    });
  } catch (error) {
    console.error(`فشل بناء المحتوى: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
