// content-bundles.mjs — منطق بناء حزم المحتوى (نصوص الأسئلة داخل التطبيق + وسائط R2).
// وحدات نقية تُستخدم من scripts/build-content.mjs ومن الاختبارات.
import crypto from 'node:crypto';

export const CONTENT_SCHEMA_VERSION = 2;
export const DEFAULT_TEXT_LIMIT_BYTES = 100 * 1024 * 1024; // 100 MiB

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function byteLength(text) {
  return Buffer.byteLength(String(text), 'utf8');
}

function stableCompare(a, b) {
  const left = String(a);
  const right = String(b);
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function assertSubjectId(subjectId) {
  const id = String(subjectId ?? '').trim();
  if (!id || id === '.' || id === '..' || /[\\/:*?"<>|\u0000-\u001F]/.test(id)) {
    throw new Error(`subjectId غير صالح: ${JSON.stringify(subjectId)}`);
  }
  return id;
}

function safeFileSegment(value, fallback = 'unit') {
  const slug = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  if (slug) return slug;
  return `${fallback}-${sha256Hex(String(value ?? '')).slice(0, 8)}`;
}

/**
 * يقسّم أسئلة كل مادة إلى وحدات (موضوعات) ويكتب ملفات JSON مستقلة.
 * @param {Record<string, object[]>|Map<string, object[]>} subjectsQuestions
 */
export function buildCoreBundle(subjectsQuestions, {
  generatedAt = new Date().toISOString(),
  limitBytes = DEFAULT_TEXT_LIMIT_BYTES,
} = {}) {
  const entries = subjectsQuestions instanceof Map
    ? [...subjectsQuestions.entries()]
    : Object.entries(subjectsQuestions || {});
  const subjectIds = entries.map(([id]) => id).sort(stableCompare);

  const files = new Map();
  const manifestSubjects = {};
  let totalBytes = 0;
  let totalUnits = 0;
  let totalQuestions = 0;

  for (const rawSubjectId of subjectIds) {
    const subjectId = assertSubjectId(rawSubjectId);
    const list = entries.find(([id]) => id === rawSubjectId)?.[1];
    const questions = (Array.isArray(list) ? list : [])
      .filter((q) => q && typeof q === 'object')
      .map((q) => ({ ...q, subjectId: q.subjectId || subjectId }))
      .sort((a, b) => stableCompare(a.id, b.id));

    const byTopic = new Map();
    questions.forEach((q) => {
      const topic = String(q.topic ?? '').trim() || 'عام';
      if (!byTopic.has(topic)) byTopic.set(topic, []);
      byTopic.get(topic).push(q);
    });

    const usedSlugs = new Set();
    const units = [];
    let subjectBytes = 0;
    const topics = [...byTopic.keys()].sort(stableCompare);

    for (const topic of topics) {
      const base = safeFileSegment(topic);
      let slug = base;
      let suffix = 2;
      while (usedSlugs.has(slug)) {
        slug = `${base}-${suffix}`;
        suffix += 1;
      }
      usedSlugs.add(slug);

      const unitQuestions = byTopic.get(topic);
      const file = `subjects/${subjectId}/${slug}.json`;
      const body = `${JSON.stringify({ subjectId, unit: topic, questions: unitQuestions })}\n`;
      const bytes = byteLength(body);
      const sha256 = sha256Hex(body);
      files.set(file, body);
      units.push({
        id: slug,
        title: topic,
        file,
        count: unitQuestions.length,
        bytes,
        sha256,
      });
      subjectBytes += bytes;
      totalQuestions += unitQuestions.length;
    }

    const version = sha256Hex(units.map((u) => `${u.file}:${u.sha256}`).join('\n'));
    manifestSubjects[subjectId] = {
      count: questions.length,
      version,
      bytes: subjectBytes,
      units,
    };
    totalBytes += subjectBytes;
    totalUnits += units.length;
  }

  const manifest = {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    kind: 'core',
    generatedAt,
    subjects: manifestSubjects,
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  const report = {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    subjects: Object.keys(manifestSubjects).length,
    units: totalUnits,
    questions: totalQuestions,
    textBytes: totalBytes,
    manifestBytes: byteLength(manifestJson),
    limitBytes,
    withinLimit: totalBytes <= limitBytes,
  };
  return { manifest, manifestJson, files, report };
}

/**
 * يتحقق من ميزانية النص المضمّن ويرمي خطأً تقريرياً قبل تجاوز الحد.
 */
export function assertTextBudget(report, limitBytes = report.limitBytes) {
  if (report.textBytes <= limitBytes) return report;
  const mb = (n) => (n / (1024 * 1024)).toFixed(2);
  throw new Error(
    `تجاوز حد نصوص الأسئلة المضمّنة: ${mb(report.textBytes)} MB > ${mb(limitBytes)} MB `
    + `(${report.subjects} مادة، ${report.units} وحدة، ${report.questions} سؤال). `
    + 'قلّل النص أو ارفع الحد صراحةً عبر --text-limit-mb قبل البناء.',
  );
}

export const MEDIA_KIND_BY_EXT = {
  '.pdf': 'pdf',
  '.png': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.webp': 'image',
  '.gif': 'image',
  '.svg': 'image',
  '.avif': 'image',
  '.epub': 'book',
  '.mobi': 'book',
  '.azw3': 'book',
  '.doc': 'doc',
  '.docx': 'doc',
  '.ppt': 'doc',
  '.pptx': 'doc',
};

export function mediaKindFromPath(filePath) {
  const name = String(filePath ?? '').toLowerCase();
  const dot = name.lastIndexOf('.');
  const ext = dot >= 0 ? name.slice(dot) : '';
  return MEDIA_KIND_BY_EXT[ext] || 'file';
}

/**
 * ينظّف مساراً نسبياً للوسائط ويمنع الخروج من المجلد.
 * يعيد مقاطع المسار المنقّاة.
 */
export function sanitizeRelativePath(relPath) {
  const raw = String(relPath ?? '').replace(/\\/g, '/').trim();
  if (!raw) return [];
  const segments = raw.split('/').filter((s) => s !== '' && s !== '.');
  if (segments.some((s) => s === '..' || s.includes('\0') || /^[A-Za-z]:/.test(s))) {
    throw new Error(`مسار وسائط غير آمن: ${relPath}`);
  }
  return segments;
}

/** يبني manifest الوسائط (للرفع إلى R2) من قائمة ملفات محسوبة مسبقاً. */
export function buildMediaManifest(subjectsFiles, {
  generatedAt = new Date().toISOString(),
} = {}) {
  const entries = subjectsFiles instanceof Map
    ? [...subjectsFiles.entries()]
    : Object.entries(subjectsFiles || {});
  const subjectIds = entries.map(([id]) => id).sort(stableCompare);
  const subjects = {};
  let totalFiles = 0;
  let totalBytes = 0;

  for (const rawSubjectId of subjectIds) {
    const subjectId = assertSubjectId(rawSubjectId);
    const rawFiles = entries.find(([id]) => id === rawSubjectId)?.[1];
    const files = (Array.isArray(rawFiles) ? rawFiles : [])
      .map((file) => {
        const segments = sanitizeRelativePath(file.relPath ?? file.path);
        const key = `media/${subjectId}/${segments.join('/')}`;
        const bytes = Number(file.bytes);
        const sha256 = String(file.sha256 || '').toLowerCase();
        if (!/^[0-9a-f]{64}$/.test(sha256)) {
          throw new Error(`sha256 غير صالح للملف ${key}`);
        }
        if (!Number.isFinite(bytes) || bytes < 0) {
          throw new Error(`حجم غير صالح للملف ${key}`);
        }
        return {
          path: key,
          title: String(file.title || segments[segments.length - 1] || key),
          kind: file.kind || mediaKindFromPath(key),
          bytes,
          sha256,
          version: sha256.slice(0, 12),
        };
      })
      .sort((a, b) => stableCompare(a.path, b.path));

    const totalSubjectBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    const version = sha256Hex(files.map((f) => `${f.path}:${f.sha256}`).join('\n'));
    subjects[subjectId] = {
      version,
      totalBytes: totalSubjectBytes,
      files,
    };
    totalFiles += files.length;
    totalBytes += totalSubjectBytes;
  }

  const manifest = {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    kind: 'media',
    generatedAt,
    subjects,
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  return {
    manifest,
    manifestJson,
    report: {
      subjects: Object.keys(subjects).length,
      files: totalFiles,
      bytes: totalBytes,
      manifestBytes: byteLength(manifestJson),
    },
  };
}

/** يتحقق من بنية manifest الوسائط القادم من الخادم. */
export function isMediaManifest(data) {
  if (!data || typeof data !== 'object') return false;
  if (data.kind !== 'media' || data.schemaVersion !== CONTENT_SCHEMA_VERSION) return false;
  return Boolean(data.subjects && typeof data.subjects === 'object');
}
