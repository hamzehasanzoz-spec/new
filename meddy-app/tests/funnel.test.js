import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('سياسة الخصوصية تسمّي المضيف الحالي لا Vercel', () => {
  const privacy = read('public/privacy.html');
  assert.match(privacy, /Cloudflare/);
  assert.equal(/Vercel/.test(privacy), false, 'المضيف تغيّر إلى Cloudflare Pages');
});

test('سياسة الخصوصية تفصّل ما يُقاس وما لا يُقاس', () => {
  const privacy = read('public/privacy.html');
  for (const needle of ['LCP', 'INP', 'sessionStorage', 'لا نرسل نص أي سؤال']) {
    assert.ok(privacy.includes(needle), `السياسة تذكر ${needle}`);
  }
});

test('حدث القمع الأساسي يُسجَّل حيث يحدث فعلاً', () => {
  const app = read('src/App.jsx');
  const auth = read('src/features/app/useAppAuth.js');
  assert.match(app, /track\('landing_view'/);
  assert.match(auth, /track\('auth_signup'/);
  assert.match(auth, /track\('auth_login'/);

  const exam = read('src/features/exam/useExam.js');
  assert.match(exam, /track\('exam_start'/);
  assert.match(exam, /track\('exam_complete'/);

  const waitlist = read('src/components/Waitlist.jsx');
  assert.match(waitlist, /track\('waitlist_join'/);
});
