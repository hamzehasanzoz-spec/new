import { test } from 'node:test';
import assert from 'node:assert/strict';

const local = new Map();
globalThis.localStorage = {
  getItem: (k) => (local.has(k) ? local.get(k) : null),
  setItem: (k, v) => local.set(k, String(v)),
  removeItem: (k) => local.delete(k),
};

const MANIFEST = {
  schemaVersion: 1,
  subjects: {
    anatomy: { file: 'subjects/anatomy.json', count: 1, version: 'v1' },
    cardio: { file: 'subjects/cardio.json', count: 1, version: 'v1' },
  },
};

function question(id, subjectId) {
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
  };
}

const routes = {
  '/content/manifest.json': MANIFEST,
  '/content/subjects/anatomy.json': { questions: [question('med-y1-anatomy-cell-q001', 'anatomy')] },
  '/content/subjects/cardio.json': { questions: [question('med-y1-cardio-cell-q001', 'cardio')] },
};

globalThis.fetch = async (url) => {
  const match = Object.keys(routes).find((key) => String(url).startsWith(key));
  if (!match) return new Response('not found', { status: 404 });
  return new Response(JSON.stringify(routes[match]), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

const {
  clearContentCache, downloadSubjectPack, listSubjectPacks, removeSubjectPack,
} = await import('../src/content/library.js');

test('downloadSubjectPack يسجّل الحزمة بالعنوان والعدد', async () => {
  local.clear();
  await clearContentCache();

  const res = await downloadSubjectPack('anatomy', { title: 'التشريح' });
  assert.deepEqual(res, { ok: true, count: 1 });

  const packs = listSubjectPacks();
  assert.equal(packs.length, 1);
  assert.equal(packs[0].subjectId, 'anatomy');
  assert.equal(packs[0].title, 'التشريح');
  assert.equal(packs[0].count, 1);
  assert.ok(packs[0].at > 0);
});

test('listSubjectPacks يعيد الأحدث أولاً ويتجاهل الصفوف التالفة', async () => {
  local.clear();
  local.set('meddy_offline_packs_v1', JSON.stringify({
    old: { at: 100, count: 2, title: 'قديمة' },
    fresh: { at: 900, count: 4, title: 'جديدة' },
    broken: null,
  }));

  const packs = listSubjectPacks();
  assert.deepEqual(packs.map((p) => p.subjectId), ['fresh', 'old']);
  assert.equal(packs[0].count, 4);

  local.set('meddy_offline_packs_v1', '{not json');
  assert.deepEqual(listSubjectPacks(), []);
});

test('removeSubjectPack يحذف التسجيل فقط', async () => {
  local.clear();
  await clearContentCache();
  await downloadSubjectPack('anatomy', { title: 'التشريح' });
  await downloadSubjectPack('cardio', { title: 'القلب' });
  assert.equal(listSubjectPacks().length, 2);

  await removeSubjectPack('anatomy');

  const packs = listSubjectPacks();
  assert.equal(packs.length, 1);
  assert.equal(packs[0].subjectId, 'cardio');
});

test('downloadSubjectPack يعيد missing لمادة بلا ملف', async () => {
  local.clear();
  await clearContentCache();
  const res = await downloadSubjectPack('unknown', { title: '؟' });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'missing');
  assert.deepEqual(listSubjectPacks(), []);
});
