import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  loadManifest, loadSubject, getSubjectQuestions, getLoadedSubjectIds,
  clearContentCache, getContentBase, subscribeContent,
} from '../src/content/library.js';
import { buildSessions, buildStageChallenge } from '../src/features/learn/sessions.js';

const MANIFEST = {
  schemaVersion: 1,
  subjects: {
    anatomy: { file: 'subjects/anatomy.json', count: 2, version: 'v1' },
  },
};

function validQuestion(id = 'med-y1-anatomy-cell-q001', extra = {}) {
  return {
    id,
    faculty: 'medicine',
    year: 1,
    subjectId: 'anatomy',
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

function installFetch(routes) {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const match = Object.keys(routes).find((key) => String(url).startsWith(key));
    if (!match) return new Response('not found', { status: 404 });
    const body = routes[match];
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return calls;
}

test('getContentBase يعيد مسار المحتوى الافتراضي', () => {
  assert.equal(getContentBase(), '/content');
});

test('loadManifest يعيد manifest فارغاً عند فشل الشبكة', async () => {
  await clearContentCache();
  globalThis.fetch = async () => new Response('offline', { status: 500 });
  const manifest = await loadManifest();
  assert.deepEqual(manifest.subjects, {});
  assert.equal(manifest.schemaVersion, 1);
});

test('loadSubject يجلب manifest ثم ملف المادة ويُنقّي الأسئلة غير الصالحة', async () => {
  await clearContentCache();
  const calls = installFetch({
    '/content/manifest.json': MANIFEST,
    '/content/subjects/anatomy.json': {
      subjectId: 'anatomy',
      questions: [
        validQuestion(),
        validQuestion('med-y1-anatomy-cell-q002', { prompt: 'سؤال بلا شرح كافٍ', explanation: 'قصير' }),
        null,
      ],
    },
  });

  const entry = await loadSubject('anatomy');
  assert.equal(entry.found, true);
  assert.equal(entry.questions.length, 1);
  assert.equal(entry.questions[0].id, 'med-y1-anatomy-cell-q001');
  assert.equal(getSubjectQuestions('anatomy').length, 1);
  assert.deepEqual(getLoadedSubjectIds(), ['anatomy']);
  assert.ok(calls.some((url) => url.startsWith('/content/subjects/anatomy.json?v=v1')));
});

test('loadSubject يعيد المحمّل سابقاً دون طلب شبكة جديد', async () => {
  await clearContentCache();
  const calls = installFetch({
    '/content/manifest.json': MANIFEST,
    '/content/subjects/anatomy.json': { questions: [validQuestion()] },
  });
  await loadSubject('anatomy');
  const before = calls.length;
  const again = await loadSubject('anatomy');
  assert.equal(again.found, true);
  assert.equal(calls.length, before);
});

test('loadSubject لمادة غير موجودة في manifest لا يطلب الشبكة', async () => {
  await clearContentCache();
  const calls = installFetch({ '/content/manifest.json': MANIFEST });
  const entry = await loadSubject('physiology');
  assert.equal(entry.found, false);
  assert.deepEqual(entry.questions, []);
  // طلبان فقط: فحص manifest الحزمة المضمّنة (404) ثم manifest القديم.
  assert.equal(calls.length, 2);
  assert.ok(calls[0].startsWith('/content/bundle/manifest.json'));
  assert.ok(calls[1].startsWith('/content/manifest.json'));
});

test('loadSubject يعيد حالة فشل هادئة عند خطأ ملف المادة', async () => {
  await clearContentCache();
  installFetch({ '/content/manifest.json': MANIFEST });
  const entry = await loadSubject('anatomy');
  assert.equal(entry.found, false);
  assert.equal(entry.error, true);
  assert.deepEqual(entry.questions, []);
});

test('subscribeContent يُبلَّغ عند تحميل مادة ويُلغى بنجاح', async () => {
  await clearContentCache();
  installFetch({
    '/content/manifest.json': MANIFEST,
    '/content/subjects/anatomy.json': { questions: [validQuestion()] },
  });
  let notified = 0;
  const unsubscribe = subscribeContent(() => { notified += 1; });
  await loadSubject('anatomy');
  assert.ok(notified >= 1);
  unsubscribe();
  await clearContentCache();
  const afterUnsubscribe = notified;
  await loadSubject('anatomy');
  assert.equal(notified, afterUnsubscribe);
});

test('أسئلة المكتبة المحمّلة تدخل جلسات المادة تلقائياً', async () => {
  await clearContentCache();
  installFetch({
    '/content/manifest.json': MANIFEST,
    '/content/subjects/anatomy.json': { questions: [validQuestion()] },
  });
  const subject = { id: 'anatomy', legacyLessons: [], questions: [] };
  assert.equal(buildSessions(subject).length, 0);

  await loadSubject('anatomy');
  const sessions = buildSessions(subject);
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].questions.length, 1);
  assert.equal(sessions[0].questions[0].id, 'med-y1-anatomy-cell-q001');
  assert.ok(buildStageChallenge(subject));
});

