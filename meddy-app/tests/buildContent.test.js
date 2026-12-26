import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {
  assertTextBudget,
  buildCoreBundle,
  buildMediaManifest,
  DEFAULT_TEXT_LIMIT_BYTES,
  isMediaManifest,
  mediaKindFromPath,
  sanitizeRelativePath,
  sha256Hex,
} from '../scripts/content-bundles.mjs';
import { buildContent } from '../scripts/build-content.mjs';

const quietLogger = { log() {}, warn() {} };

function question(id, subjectId, topic = 'الخلية', extra = {}) {
  return {
    id,
    faculty: 'medicine',
    year: 1,
    subjectId,
    topic,
    type: 'mcq',
    difficulty: 1,
    prompt: 'ما الوحدة الأساسية لبناء جسم الإنسان؟',
    options: ['الخلية', 'النسيج', 'العضو'],
    answer: 0,
    explanation: 'الخلية هي أصغر وحدة حية قادرة على أداء وظائف الحياة.',
    source: 'تشريح غراي',
    tags: ['cell'],
    ...extra,
  };
}

test('buildCoreBundle يقسّم الأسئلة حسب المادة/الموضوع ويكتب manifest إصدار 2', () => {
  const bundle = buildCoreBundle({
    physiology: [question('med-y1-phys-q001', 'physiology', 'القلب')],
    anatomy: [
      question('med-y1-anat-cell-q002', 'anatomy', 'الخلية'),
      question('med-y1-anat-cell-q001', 'anatomy', 'الخلية'),
      question('med-y1-anat-tissue-q001', 'anatomy', 'الأنسجة'),
    ],
  }, { generatedAt: '2026-01-01T00:00:00.000Z' });

  assert.equal(bundle.manifest.schemaVersion, 2);
  assert.equal(bundle.manifest.kind, 'core');
  assert.deepEqual(Object.keys(bundle.manifest.subjects), ['anatomy', 'physiology']);
  const anatomy = bundle.manifest.subjects.anatomy;
  assert.equal(anatomy.count, 3);
  assert.equal(anatomy.units.length, 2);
  assert.equal(bundle.report.questions, 4);
  assert.equal(bundle.report.subjects, 2);
  assert.equal(bundle.report.withinLimit, true);
  assert.equal(bundle.report.limitBytes, DEFAULT_TEXT_LIMIT_BYTES);

  for (const unit of anatomy.units) {
    assert.match(unit.file, /^subjects\/anatomy\/[a-z0-9-]+\.json$/);
    assert.equal(unit.bytes, Buffer.byteLength(bundle.files.get(unit.file), 'utf8'));
    assert.equal(unit.sha256, sha256Hex(bundle.files.get(unit.file)));
    const body = JSON.parse(bundle.files.get(unit.file));
    assert.equal(body.subjectId, 'anatomy');
    assert.equal(body.unit, unit.title);
    assert.equal(body.questions.length, unit.count);
    const ids = body.questions.map((q) => q.id);
    assert.deepEqual(ids, [...ids].sort());
  }
  // إعادة البناء بنفس المدخلات تعطي نفس الإصدار (بنية حتمية).
  const again = buildCoreBundle({
    anatomy: [
      question('med-y1-anat-cell-q002', 'anatomy', 'الخلية'),
      question('med-y1-anat-cell-q001', 'anatomy', 'الخلية'),
      question('med-y1-anat-tissue-q001', 'anatomy', 'الأنسجة'),
    ],
  }, { generatedAt: '2026-02-02T00:00:00.000Z' });
  assert.equal(again.manifest.subjects.anatomy.version, anatomy.version);
});

test('buildCoreBundle يمنع تصادم أسماء الوحدات ويولّد أسماء عربية آمنة', () => {
  const bundle = buildCoreBundle({
    anatomy: [
      question('med-y1-anat-a-q001', 'anatomy', 'Cell'),
      question('med-y1-anat-a-q002', 'anatomy', 'cell'),
      question('med-y1-anat-b-q001', 'anatomy', 'الخلية'),
    ],
  });
  const ids = bundle.manifest.subjects.anatomy.units.map((u) => u.id);
  assert.equal(new Set(ids).size, 3);
  assert.ok(ids.includes('cell'));
  assert.ok(ids.includes('cell-2'));
  assert.ok(ids.some((id) => id.startsWith('unit-')));
});

test('buildCoreBundle يرفض subjectId غير صالح', () => {
  assert.throws(() => buildCoreBundle({ '../evil': [] }), /subjectId غير صالح/);
});

test('assertTextBudget يسمح ضمن الحد ويرفض التجاوز برسالة تقريرية', () => {
  const ok = { textBytes: 100, limitBytes: 100, subjects: 1, units: 1, questions: 1 };
  assert.equal(assertTextBudget(ok), ok);
  assert.throws(
    () => assertTextBudget({
      textBytes: 101 * 1024 * 1024,
      limitBytes: 100 * 1024 * 1024,
      subjects: 3,
      units: 12,
      questions: 5000,
    }),
    (error) => /101\.00 MB > 100\.00 MB/.test(error.message)
      && /3 مادة، 12 وحدة، 5000 سؤال/.test(error.message),
  );
});

test('buildMediaManifest يبني manifest وسائط صالحاً مع أنواع و sha256', () => {
  const pdfSha = sha256Hex('pdf-bytes');
  const imgSha = sha256Hex('png-bytes');
  const result = buildMediaManifest({
    anatomy: [
      { relPath: 'img/diagram.PNG', title: 'مخطط', bytes: 9, sha256: imgSha },
      { relPath: 'pdfs/notes.pdf', bytes: 9, sha256: pdfSha },
    ],
  }, { generatedAt: '2026-01-01T00:00:00.000Z' });

  assert.equal(result.manifest.schemaVersion, 2);
  assert.equal(result.manifest.kind, 'media');
  assert.equal(isMediaManifest(result.manifest), true);
  assert.equal(isMediaManifest({}), false);
  assert.equal(result.report.files, 2);
  assert.equal(result.report.bytes, 18);
  const files = result.manifest.subjects.anatomy.files;
  assert.deepEqual(files.map((f) => f.path), ['media/anatomy/img/diagram.PNG', 'media/anatomy/pdfs/notes.pdf']);
  assert.equal(files[0].kind, 'image');
  assert.equal(files[0].sha256, imgSha);
  assert.equal(files[1].kind, 'pdf');
  assert.equal(files[1].version, pdfSha.slice(0, 12));
});

test('sanitizeRelativePath و buildMediaManifest يرفضان المسارات الخبيثة و sha غير الصالح', () => {
  assert.deepEqual(sanitizeRelativePath('img\\diagram.png'), ['img', 'diagram.png']);
  assert.throws(() => sanitizeRelativePath('../secret.pdf'), /غير آمن/);
  assert.throws(() => sanitizeRelativePath('img/../../secret.pdf'), /غير آمن/);
  assert.throws(() => buildMediaManifest({
    anatomy: [{ relPath: '../evil.pdf', bytes: 1, sha256: 'a'.repeat(64) }],
  }), /غير آمن/);
  assert.throws(() => buildMediaManifest({
    anatomy: [{ relPath: 'ok.pdf', bytes: 1, sha256: 'not-a-sha' }],
  }), /sha256 غير صالح/);
  assert.equal(mediaKindFromPath('a/b/book.epub'), 'book');
  assert.equal(mediaKindFromPath('a/b/scan.jpeg'), 'image');
  assert.equal(mediaKindFromPath('a/b/archive.zip'), 'file');
});

test('buildContent يبني bundle النصوص و remote الوسائط ويستبعد غير الصالح', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'meddy-content-'));
  try {
    const questionsSrc = path.join(tmp, 'content-src');
    const mediaSrc = path.join(tmp, 'media-src');
    const bundleOut = path.join(tmp, 'bundle-out');
    const remoteOut = path.join(tmp, 'remote-out');
    await fs.mkdir(path.join(questionsSrc, 'subjects'), { recursive: true });
    await fs.mkdir(path.join(mediaSrc, 'anatomy', 'img'), { recursive: true });
    await fs.mkdir(path.join(mediaSrc, 'anatomy', 'pdfs'), { recursive: true });

    const valid = question('med-y1-anat-cell-q001', 'anatomy', 'الخلية');
    const invalid = question('bad', 'anatomy', 'الخلية', { explanation: 'قصير' });
    await fs.writeFile(path.join(questionsSrc, 'subjects', 'anatomy.json'), JSON.stringify({
      subjectId: 'anatomy',
      questions: [valid, invalid],
    }), 'utf8');
    const pdfBytes = Buffer.from('%PDF-1.4 fake');
    const imgBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    await fs.writeFile(path.join(mediaSrc, 'anatomy', 'pdfs', 'notes.pdf'), pdfBytes);
    await fs.writeFile(path.join(mediaSrc, 'anatomy', 'img', 'diagram.png'), imgBytes);
    await fs.writeFile(path.join(mediaSrc, 'stray.txt'), 'skip me');
    await fs.writeFile(path.join(mediaSrc, 'media-meta.json'), JSON.stringify({
      files: { 'anatomy/pdfs/notes.pdf': { title: 'ملزمة التشريح' } },
    }), 'utf8');
    await fs.mkdir(bundleOut, { recursive: true });
    await fs.writeFile(path.join(bundleOut, 'stale.txt'), 'old');

    const result = await buildContent({
      questionsSrc,
      bundleOut,
      mediaSrc,
      remoteOut,
      generatedAt: '2026-01-01T00:00:00.000Z',
      logger: quietLogger,
    });

    assert.equal(result.bundle.questions, 1);
    assert.equal(result.media.files, 2);
    const manifest = JSON.parse(await fs.readFile(path.join(bundleOut, 'manifest.json'), 'utf8'));
    assert.equal(manifest.kind, 'core');
    assert.equal(manifest.subjects.anatomy.count, 1);
    const unitFile = manifest.subjects.anatomy.units[0].file;
    assert.equal(await fs.stat(path.join(bundleOut, unitFile)).then(() => true), true);
    await assert.rejects(fs.stat(path.join(bundleOut, 'stale.txt')));
    await assert.rejects(fs.stat(path.join(bundleOut, 'subjects', 'anatomy.json'))); // legacy source not copied

    const mediaManifest = JSON.parse(await fs.readFile(path.join(remoteOut, 'manifest.json'), 'utf8'));
    assert.equal(mediaManifest.kind, 'media');
    const files = mediaManifest.subjects.anatomy.files;
    assert.equal(files.length, 2);
    const pdfEntry = files.find((f) => f.path.endsWith('notes.pdf'));
    assert.equal(pdfEntry.title, 'ملزمة التشريح');
    assert.equal(pdfEntry.sha256, sha256Hex(pdfBytes));
    assert.deepEqual(
      await fs.readFile(path.join(remoteOut, 'media', 'anatomy', 'pdfs', 'notes.pdf')),
      pdfBytes,
    );
    assert.equal(result.media.skipped ?? 0, 0);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

test('buildContent يقرأ subjects/*.json تلقائياً عند غياب manifest قديم', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'meddy-content-'));
  try {
    const questionsSrc = path.join(tmp, 'content-src');
    const mediaSrc = path.join(tmp, 'media-src');
    await fs.mkdir(path.join(questionsSrc, 'subjects'), { recursive: true });
    await fs.mkdir(path.join(mediaSrc, 'anatomy'), { recursive: true });
    await fs.writeFile(path.join(questionsSrc, 'subjects', 'anatomy.json'), JSON.stringify({
      questions: [question('med-y1-anat-q001', 'anatomy')],
    }), 'utf8');
    await fs.writeFile(path.join(mediaSrc, 'anatomy', 'doc.pdf'), Buffer.from('abc'));

    const result = await buildContent({
      questionsSrc,
      bundleOut: path.join(tmp, 'bundle'),
      mediaSrc,
      remoteOut: path.join(tmp, 'remote'),
      logger: quietLogger,
    });
    assert.equal(result.manifest.subjects.anatomy.count, 1);
    assert.equal(result.mediaManifest.subjects.anatomy.files[0].path, 'media/anatomy/doc.pdf');
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

test('buildContent يرفض تجاوز حد النص قبل حذف/كتابة أي ملف', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'meddy-content-'));
  try {
    const questionsSrc = path.join(tmp, 'content-src');
    const mediaSrc = path.join(tmp, 'media-src');
    const bundleOut = path.join(tmp, 'bundle');
    const remoteOut = path.join(tmp, 'remote');
    await fs.mkdir(path.join(questionsSrc, 'subjects'), { recursive: true });
    await fs.mkdir(mediaSrc, { recursive: true });
    await fs.mkdir(bundleOut, { recursive: true });
    await fs.writeFile(path.join(bundleOut, 'sentinel.txt'), 'keep me');
    await fs.writeFile(path.join(questionsSrc, 'subjects', 'anatomy.json'), JSON.stringify({
      questions: [question('med-y1-anat-q001', 'anatomy')],
    }), 'utf8');

    await assert.rejects(
      buildContent({
        questionsSrc,
        bundleOut,
        mediaSrc,
        remoteOut,
        textLimitBytes: 50,
        logger: quietLogger,
      }),
      /تجاوز حد نصوص الأسئلة/,
    );
    assert.equal(await fs.readFile(path.join(bundleOut, 'sentinel.txt'), 'utf8'), 'keep me');
    await assert.rejects(fs.stat(remoteOut));
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

test('buildContent يرفض أن يحتوي مجلد الإخراج على المصدر', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'meddy-content-'));
  try {
    const questionsSrc = path.join(tmp, 'content-src');
    await fs.mkdir(questionsSrc, { recursive: true });
    await assert.rejects(
      buildContent({
        questionsSrc,
        bundleOut: questionsSrc,
        mediaSrc: path.join(tmp, 'media'),
        remoteOut: path.join(tmp, 'remote'),
        logger: quietLogger,
      }),
      /لا يمكن أن يحتوي مجلد الأسئلة/,
    );
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
