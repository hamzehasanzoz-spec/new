import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildCoreBundle } from '../scripts/content-bundles.mjs';

const local = new Map();
globalThis.localStorage = {
  getItem: (k) => (local.has(k) ? local.get(k) : null),
  setItem: (k, v) => local.set(k, String(v)),
  removeItem: (k) => local.delete(k),
};

function createCachesMock() {
  const stores = new Map();
  const normalize = (req) => new URL(typeof req === 'string' ? req : req.url, 'https://app.test').href;
  const cacheFor = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      async match(req) {
        const stored = store.get(normalize(req));
        return stored ? stored.clone() : undefined;
      },
      async put(req, res) {
        store.set(normalize(req), res.clone());
      },
      async delete(req) {
        return store.delete(normalize(req));
      },
    };
  };
  return {
    async open(name) { return cacheFor(name); },
    async delete(name) { return stores.delete(name); },
    _entries(name) { return stores.get(name) || new Map(); },
  };
}
globalThis.caches = createCachesMock();

function question(id, subjectId = 'anatomy', extra = {}) {
  return {
    id,
    faculty: 'medicine',
    year: 1,
    subjectId,
    topic: 'الخلية',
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

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const bytesOf = (text) => new TextEncoder().encode(text);
const json = (data) => new Response(JSON.stringify(data), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
});

function streamResponse(bytes, { status = 200, chunkSize = 4, failAfter = Infinity } = {}) {
  let pos = 0;
  return new Response(new ReadableStream({
    pull(controller) {
      if (pos >= bytes.length) {
        controller.close();
        return;
      }
      if (pos >= failAfter) {
        controller.error(new Error('network drop'));
        return;
      }
      const end = Math.min(bytes.length, pos + chunkSize, failAfter);
      controller.enqueue(bytes.slice(pos, end));
      pos = end;
    },
  }), { status, headers: { 'Content-Type': 'application/octet-stream' } });
}

const requests = [];
let routes = new Map();
function installRoutes(next) {
  routes = new Map(Object.entries(next));
  requests.length = 0;
}
globalThis.fetch = async (url, options = {}) => {
  const target = String(url);
  requests.push({ url: target, headers: options.headers || {}, options });
  const handler = routes.get(target);
  if (!handler) return new Response('not found', { status: 404 });
  return typeof handler === 'function' ? handler(target, options) : json(handler);
};

const {
  clearContentCache, downloadSubjectPack, getMediaBase, getMediaPack, getSubjectPack,
  listSubjectPacks, loadMediaManifest, loadSubject, removeSubjectPack, resolveMediaUrl,
  setMediaBase,
} = await import('../src/content/library.js');

function installCore(questionsBySubject) {
  const core = buildCoreBundle(questionsBySubject, { generatedAt: '2026-01-01T00:00:00.000Z' });
  const map = { '/content/bundle/manifest.json': core.manifest };
  for (const meta of Object.values(core.manifest.subjects)) {
    for (const unit of meta.units || []) {
      const url = `/content/bundle/${unit.file}?v=${unit.sha256.slice(0, 16)}`;
      map[url] = () => new Response(core.files.get(unit.file), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  return map;
}

async function reset() {
  local.clear();
  await clearContentCache();
  setMediaBase('https://media.test');
  requests.length = 0;
}

test('العميل يفضّل bundle/manifest.json ويجمع وحدات المادة وينقّي الأسئلة', async () => {
  await reset();
  const map = installCore({
    anatomy: [
      question('med-y1-anat-cell-q001'),
      question('med-y1-anat-cell-q002', 'anatomy', { topic: 'الأنسجة' }),
      question('med-y1-anat-bad-q003', 'anatomy', { explanation: 'قصير' }),
    ],
  });
  map['/content/manifest.json'] = {
    schemaVersion: 1,
    subjects: { anatomy: { file: 'subjects/anatomy.json', count: 1, version: 'legacy' } },
  };
  installRoutes(map);

  const entry = await loadSubject('anatomy');
  assert.equal(entry.found, true);
  assert.equal(entry.questions.length, 2);
  assert.deepEqual(entry.questions.map((q) => q.id).sort(), [
    'med-y1-anat-cell-q001', 'med-y1-anat-cell-q002',
  ]);
  assert.ok(requests.some((r) => r.url.startsWith('/content/bundle/subjects/anatomy/')));
  assert.equal(requests.some((r) => r.url.startsWith('/content/manifest.json')), false);
  assert.equal(requests.some((r) => r.url.includes('subjects/anatomy.json?v=')), false);
});

test('تنزيل حزمة المادة يجلب وسائط R2 ويستكمل التنزيل بعد الانقطاع ويتحقق من SHA-256', async () => {
  await reset();
  const coreRoutes = installCore({ anatomy: [question('med-y1-anat-cell-q001')] });
  const img = bytesOf('PNGDATA-0123456789-abcdefghijklmnopqrstuvwxyz');
  const pdf = bytesOf('%PDF-1.4 first version payload with enough bytes');
  const old = bytesOf('old-file-content');
  const imgUrl = 'https://media.test/media/anatomy/img/a.png';
  const pdfUrl = 'https://media.test/media/anatomy/pdfs/notes.pdf';
  const oldUrl = 'https://media.test/media/anatomy/old.bin';
  const manifest = {
    schemaVersion: 2,
    kind: 'media',
    generatedAt: '2026-01-01T00:00:00.000Z',
    subjects: {
      anatomy: {
        version: 'm1',
        totalBytes: img.length + pdf.length + old.length,
        files: [
          { path: 'media/anatomy/img/a.png', kind: 'image', bytes: img.length, sha256: sha256(img) },
          { path: 'media/anatomy/pdfs/notes.pdf', kind: 'pdf', bytes: pdf.length, sha256: sha256(pdf) },
          { path: 'media/anatomy/old.bin', kind: 'file', bytes: old.length, sha256: sha256(old) },
        ],
      },
    },
  };
  let imgCalls = 0;
  installRoutes({
    ...coreRoutes,
    'https://media.test/manifest.json': () => json(manifest),
    [imgUrl]: (url, options) => {
      imgCalls += 1;
      const range = options?.headers?.Range;
      if (range) {
        const start = Number(/bytes=(\d+)-/.exec(range)[1]);
        return streamResponse(img.slice(start), { status: 206, chunkSize: 4 });
      }
      if (imgCalls === 1) return streamResponse(img, { chunkSize: 4, failAfter: 5 });
      return new Response(img, { status: 200 });
    },
    [pdfUrl]: () => new Response(pdf, { status: 200 }),
    [oldUrl]: () => new Response(old, { status: 200 }),
  });

  const progress = [];
  const res = await downloadSubjectPack('anatomy', {
    title: 'التشريح',
    onProgress: (p) => progress.push(p),
  });
  assert.equal(res.ok, true);
  assert.equal(res.count, 1);
  assert.equal(res.media.ok, true);
  assert.equal(res.media.files, 3);
  assert.equal(res.media.downloaded, 3);
  assert.equal(res.media.skipped, 0);
  assert.equal(res.media.bytes, img.length + pdf.length + old.length);

  // استُكمل التنزيل عبر Range بعد فشل البث الأول.
  const imgRequests = requests.filter((r) => r.url === imgUrl);
  assert.equal(imgRequests.length, 2);
  assert.equal(imgRequests[0].headers.Range, undefined);
  assert.equal(imgRequests[1].headers.Range, 'bytes=5-');
  assert.equal(imgCalls, 2);

  // التقدّم تصاعدي وينتهي بالحجم الكلي.
  assert.ok(progress.length > 0);
  assert.equal(progress[progress.length - 1].loaded, res.media.bytes);
  assert.equal(progress[progress.length - 1].totalBytes, res.media.bytes);
  for (let i = 1; i < progress.length; i += 1) {
    assert.ok(progress[i].loaded >= progress[i - 1].loaded);
  }

  // الملفات المخزّنة كاملة وسليمة ولا توجد أجزاء جزئية متبقية.
  const entries = caches._entries('meddy-media-v1');
  for (const [url, bytes, type] of [
    [imgUrl, img, 'image/png'],
    [pdfUrl, pdf, 'application/pdf'],
    [oldUrl, old, 'application/octet-stream'],
  ]) {
    const stored = entries.get(new URL(url).href);
    assert.ok(stored, `missing cached ${url}`);
    const buf = Buffer.from(await stored.clone().arrayBuffer());
    assert.deepEqual(new Uint8Array(buf), bytes);
    assert.equal(stored.headers.get('content-type'), type);
  }
  for (const key of entries.keys()) {
    assert.equal(key.includes('__part='), false);
  }

  // نداء ثانٍ بنفس manifest: تخطّي كل الملفات بلا أي طلب شبكة.
  const callsBefore = requests.length;
  const again = await downloadSubjectPack('anatomy', { title: 'التشريح' });
  assert.equal(again.media.downloaded, 0);
  assert.equal(again.media.skipped, 3);
  assert.equal(again.media.bytes, 0);
  assert.equal(requests.length, callsBefore);

  // manifest جديد: ملف تغيّر + ملف أُزيل → يُنزَّل المتغيّر فقط ويُحذف المُزال.
  const pdf2 = bytesOf('%PDF-1.4 second version payload with changed bytes!!');
  manifest.subjects.anatomy.version = 'm2';
  manifest.subjects.anatomy.files = [
    { path: 'media/anatomy/img/a.png', kind: 'image', bytes: img.length, sha256: sha256(img) },
    { path: 'media/anatomy/pdfs/notes.pdf', kind: 'pdf', bytes: pdf2.length, sha256: sha256(pdf2) },
  ];
  routes.set(pdfUrl, () => new Response(pdf2, { status: 200 }));
  await loadMediaManifest({ force: true });
  const callsBeforeV2 = requests.length;
  const v2 = await downloadSubjectPack('anatomy', { title: 'التشريح' });
  assert.equal(v2.ok, true);
  assert.equal(v2.media.files, 2);
  assert.equal(v2.media.downloaded, 1);
  assert.equal(v2.media.skipped, 1);
  assert.equal(v2.media.bytes, pdf2.length);
  const v2FileRequests = requests.slice(callsBeforeV2).filter((r) => r.url.startsWith('https://media.test/media/'));
  assert.deepEqual(v2FileRequests.map((r) => r.url), [pdfUrl]);
  assert.equal(imgCalls, 2);
  const entriesAfter = caches._entries('meddy-media-v1');
  assert.equal(entriesAfter.has(new URL(oldUrl).href), false);
  const storedPdf = Buffer.from(await entriesAfter.get(new URL(pdfUrl).href).clone().arrayBuffer());
  assert.deepEqual(new Uint8Array(storedPdf), pdf2);
  assert.equal(getMediaPack('anatomy').version, 'm2');
});

test('فشل التحقق من SHA-256 يفشل الحزمة ولا يسجّل أسئلتها', async () => {
  await reset();
  const coreRoutes = installCore({ anatomy: [question('med-y1-anat-cell-q001')] });
  const good = bytesOf('real file bytes');
  const fileUrl = 'https://media.test/media/anatomy/doc.bin';
  installRoutes({
    ...coreRoutes,
    'https://media.test/manifest.json': {
      schemaVersion: 2,
      kind: 'media',
      subjects: {
        anatomy: {
          version: 'bad',
          files: [{ path: 'media/anatomy/doc.bin', kind: 'file', bytes: good.length, sha256: sha256('different') }],
        },
      },
    },
    [fileUrl]: () => new Response(good, { status: 200 }),
  });

  const res = await downloadSubjectPack('anatomy');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'integrity');
  assert.equal(res.media.reason, 'integrity');
  assert.equal(getSubjectPack('anatomy'), null);
  assert.equal(caches._entries('meddy-media-v1').has(new URL(fileUrl).href), false);
  assert.equal(requests.filter((r) => r.url === fileUrl).length, 1);
});

test('نقص مساحة التخزين يوقف التنزيل قبل أي طلب ملف', async () => {
  await reset();
  const coreRoutes = installCore({ anatomy: [question('med-y1-anat-cell-q001')] });
  const big = new Uint8Array(300);
  const fileUrl = 'https://media.test/media/anatomy/big.pdf';
  installRoutes({
    ...coreRoutes,
    'https://media.test/manifest.json': {
      schemaVersion: 2,
      kind: 'media',
      subjects: {
        anatomy: {
          version: 'big',
          files: [{ path: 'media/anatomy/big.pdf', kind: 'pdf', bytes: big.length, sha256: sha256(big) }],
        },
      },
    },
    [fileUrl]: () => new Response(big, { status: 200 }),
  });

  const originalNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      storage: {
        estimate: async () => ({ usage: 900, quota: 1000 }),
        persist: async () => true,
      },
    },
  });
  try {
    const res = await downloadSubjectPack('anatomy');
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'storage');
    assert.equal(getSubjectPack('anatomy'), null);
    assert.equal(requests.filter((r) => r.url === fileUrl).length, 0);
  } finally {
    if (originalNav) Object.defineProperty(globalThis, 'navigator', originalNav);
  }
});

test('removeSubjectPack يحذف وسائط المادة المخزّنة ويحل resolveMediaUrl المحلي', async () => {
  await reset();
  const coreRoutes = installCore({ anatomy: [question('med-y1-anat-cell-q001')] });
  const doc = bytesOf('document bytes');
  const fileUrl = 'https://media.test/media/anatomy/doc.txt';
  installRoutes({
    ...coreRoutes,
    'https://media.test/manifest.json': {
      schemaVersion: 2,
      kind: 'media',
      subjects: {
        anatomy: {
          version: 'one',
          files: [{ path: 'media/anatomy/doc.txt', kind: 'file', bytes: doc.length, sha256: sha256(doc) }],
        },
      },
    },
    [fileUrl]: () => new Response(doc, { status: 200 }),
  });

  const res = await downloadSubjectPack('anatomy', { title: 'التشريح' });
  assert.equal(res.ok, true);
  assert.equal(listSubjectPacks().length, 1);
  assert.equal(getMediaPack('anatomy').version, 'one');

  const localUrl = await resolveMediaUrl('media/anatomy/doc.txt');
  assert.match(localUrl, /^blob:/);
  assert.equal(
    await resolveMediaUrl('media/anatomy/missing.png'),
    'https://media.test/media/anatomy/missing.png',
  );

  await removeSubjectPack('anatomy');
  assert.deepEqual(listSubjectPacks(), []);
  assert.equal(getMediaPack('anatomy'), null);
  assert.equal(caches._entries('meddy-media-v1').has(new URL(fileUrl).href), false);
});

test('بدون VITE_MEDIA_BASE لا يُطلب manifest وسائط وتعود الحزمة بشكلها القديم', async () => {
  await reset();
  setMediaBase('');
  installRoutes(installCore({ anatomy: [question('med-y1-anat-cell-q001')] }));
  assert.equal(getMediaBase(), '');
  const before = requests.length;
  const mediaManifest = await loadMediaManifest();
  assert.deepEqual(mediaManifest.subjects, {});
  assert.equal(requests.length, before);

  const res = await downloadSubjectPack('anatomy', { title: 'التشريح' });
  assert.deepEqual(res, { ok: true, count: 1 });
  assert.equal(requests.some((r) => r.url.startsWith('https://media.test')), false);
});
