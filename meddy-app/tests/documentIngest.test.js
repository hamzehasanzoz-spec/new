import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import {
  documentTitleFromFilename,
  extractDocumentText,
  indexDocumentText,
  ingestFile,
  MAX_INGEST_FILE_BYTES,
  MAX_INGEST_TEXT_CHARS,
  validateIngestFile,
} from '../src/lib/documentIngest.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('validateIngestFile يقبل PDF وTXT فقط ضمن الحدود', () => {
  assert.equal(validateIngestFile(null), 'اختر ملفاً أولاً.');
  assert.match(validateIngestFile({ name: 'file.docx', type: 'application/msword', size: 10 }), /PDF أو TXT/);
  assert.match(validateIngestFile({ name: 'big.pdf', type: 'application/pdf', size: MAX_INGEST_FILE_BYTES + 1 }), /10MB/);
  assert.match(validateIngestFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }), /فارغ/);
  assert.equal(validateIngestFile({ name: 'lecture.pdf', type: 'application/pdf', size: 1024 }), null);
  assert.equal(validateIngestFile({ name: 'notes.TXT', type: '', size: 12 }), null);
  assert.equal(validateIngestFile({ name: 'notes.txt', type: 'text/plain', size: 12 }), null);
});

test('documentTitleFromFilename ينظّف المسار والامتداد', () => {
  assert.equal(documentTitleFromFilename('محاضرة القلب.pdf'), 'محاضرة القلب');
  assert.equal(documentTitleFromFilename('C:\\docs\\notes.txt'), 'notes');
  assert.equal(documentTitleFromFilename('  .pdf '), 'ملف');
  assert.equal(documentTitleFromFilename(''), 'ملف');
});

test('indexDocumentText يرفض النص الفارغ أو الطويل قبل الاتصال', async () => {
  let called = 0;
  const fetchImpl = async () => { called += 1; return jsonResponse({ success: true }); };

  await assert.rejects(() => indexDocumentText({ filename: 'a.pdf', text: ' ', token: 't', fetchImpl }), /نص قابل للاستخراج/);
  await assert.rejects(
    () => indexDocumentText({
      filename: 'a.pdf',
      text: 'س'.repeat(MAX_INGEST_TEXT_CHARS + 1),
      token: 't',
      fetchImpl,
    }),
    /أطول من الحد/,
  );
  await assert.rejects(
    () => indexDocumentText({ filename: 'a.pdf', text: 'نص', token: '', fetchImpl }),
    /سجّل الدخول/,
  );
  assert.equal(called, 0);
});

test('indexDocumentText يرسل العقد الصحيح ويعيد documentId وchunks', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return jsonResponse({ success: true, documentId: 'doc-1', chunks: 3 });
  };
  const result = await indexDocumentText({
    filename: 'محاضرة القلب.pdf',
    title: 'محاضرة القلب',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    text: '  نص المحاضرة  ',
    token: 'access-token',
    fetchImpl,
  });

  assert.deepEqual(result, { documentId: 'doc-1', chunks: 3 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/ingest-document');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer access-token');
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body, {
    filename: 'محاضرة القلب.pdf',
    title: 'محاضرة القلب',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    text: 'نص المحاضرة',
  });
});

test('indexDocumentText يعرض رسالة الخادم العربية أو رسالة مناسبة حسب الحالة', async () => {
  await assert.rejects(
    () => indexDocumentText({
      filename: 'a.pdf',
      text: 'نص',
      token: 't',
      fetchImpl: async () => jsonResponse({ error: 'نص الملف أطول من الحد المسموح.' }, 413),
    }),
    /أطول من الحد المسموح/,
  );
  await assert.rejects(
    () => indexDocumentText({
      filename: 'a.pdf',
      text: 'نص',
      token: 't',
      fetchImpl: async () => jsonResponse({}, 401),
    }),
    /انتهت الجلسة/,
  );
  await assert.rejects(
    () => indexDocumentText({
      filename: 'a.pdf',
      text: 'نص',
      token: 't',
      fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
    }),
    /تحقّق من الاتصال/,
  );
  await assert.rejects(
    () => indexDocumentText({
      filename: 'a.pdf',
      text: 'نص',
      token: 't',
      fetchImpl: async () => jsonResponse({ success: true }, 200),
    }),
    /رد غير متوقع/,
  );
});

test('ingestFile يستخرج TXT ثم يفهرس ويمرّر المراحل بالترتيب', async () => {
  const stages = [];
  const file = {
    name: 'ملخص.txt',
    type: 'text/plain',
    size: 20,
    text: async () => 'نص تجريبي للفهرسة.',
  };
  const result = await ingestFile(file, {
    token: 'tok',
    onStage: (stage) => stages.push(stage),
    fetchImpl: async (url, init) => {
      assert.equal(url, '/api/ingest-document');
      const body = JSON.parse(init.body);
      assert.equal(body.title, 'ملخص');
      assert.equal(body.text, 'نص تجريبي للفهرسة.');
      return jsonResponse({ success: true, documentId: 'doc-2', chunks: 1 });
    },
  });
  assert.deepEqual(result, { documentId: 'doc-2', chunks: 1 });
  assert.deepEqual(stages, ['extracting', 'indexing']);
});

test('extractDocumentText يرفض الأنواع غير المدعومة قبل تحميل محرّك PDF', async () => {
  await assert.rejects(
    () => extractDocumentText({ name: 'image.png', type: 'image/png', size: 100 }),
    /PDF أو TXT/,
  );
});

test('واجهة المكتبة تربط الفهرسة الحقيقية بالأعمدة الصحيحة وتدير الحذف', () => {
  const library = read('src/features/admin/FilesLibrary.jsx');
  assert.match(library, /import IndexDocumentPanel from '\.\/IndexDocumentPanel'/);
  assert.match(library, /<IndexDocumentPanel/);
  assert.match(library, /onIndexed=\{\(\) => setDocsRefresh\(\(n\) => n \+ 1\)\}/);
  assert.match(library, /from\('documents'\)[\s\S]*?select\('id, user_id, title, filename, mime_type, size_bytes, status, chunk_count, created_at'\)/);
  assert.equal(library.includes('file_type'), false, 'لا أعمدة قديمة');
  assert.equal(library.includes('file_size'), false, 'لا أعمدة قديمة');
  assert.match(library, /query = query\.eq\('user_id', session\.user\.id\)/);
  assert.match(library, /from\('documents'\)\.delete\(\)\.eq\('id', file\.docId\)/);
  assert.match(library, /!adminMode && \(/);
  assert.match(library, /id="index-document-panel"|aria-controls="index-document-panel"/);
});

test('لوحة الفهرسة تتحقق من الجلسة وتعلن التقدّم والأخطاء لقارئ الشاشة', () => {
  const panel = read('src/features/admin/IndexDocumentPanel.jsx');
  assert.match(panel, /supabase\.auth\.getSession\(\)/);
  assert.match(panel, /ingestFile\(file, \{/);
  assert.match(panel, /role="status"/);
  assert.match(panel, /role="alert"/);
  assert.match(panel, /aria-live="polite"/);
  assert.match(panel, /id="index-document-file"/);
  assert.match(panel, /accept="\.pdf,\.txt,application\/pdf,text\/plain"/);
  assert.match(panel, /id="index-document-panel"/);
});

test('مستخرج PDF يستخدم البناء المصغّر ويعطّل eval المتوافق مع CSP', () => {
  const extractor = read('src/lib/fileExtractor.js');
  assert.match(extractor, /import\('pdfjs-dist\/build\/pdf\.min\.mjs'\)/);
  assert.match(extractor, /isEvalSupported: false/);
  assert.match(extractor, /pdf\.destroy\(\)/);
});
