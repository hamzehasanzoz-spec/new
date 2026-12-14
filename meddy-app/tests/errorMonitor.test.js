import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  sanitizeMessage, normalizeError, createErrorTracker, installErrorMonitor,
} from '../src/lib/errorMonitor.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('sanitizeMessage يزيل الروابط والبريد والمسارات والمعرّفات', () => {
  const raw = 'Failed at https://x.co/a?b=1 for user@test.com from C:\\Users\\Dell\\app.js id 123e4567-e89b-12d3-a456-426614174000';
  const clean = sanitizeMessage(raw);
  assert.equal(clean.includes('https://'), false);
  assert.equal(clean.includes('user@test.com'), false);
  assert.equal(clean.includes('C:\\Users'), false);
  assert.equal(clean.includes('123e4567'), false);
  assert.match(clean, /\[رابط\]/);
  assert.match(clean, /\[بريد\]/);
  assert.match(clean, /\[مسار\]/);
  assert.match(clean, /\[معرّف\]/);
});

test('sanitizeMessage يقصّ الطول إلى 80 حرفاً', () => {
  assert.equal(sanitizeMessage('ن'.repeat(300)).length, 80);
});

test('normalizeError يميّز الضجيج المعروف عن العطل الحقيقي', () => {
  assert.equal(normalizeError(new Error('ResizeObserver loop limit exceeded')).noise, true);
  assert.equal(normalizeError(new DOMException('aborted', 'AbortError')).noise, true);
  assert.equal(normalizeError(new Error('Cannot read properties of null')).noise, false);
  assert.equal(normalizeError('').noise, true);
});

test('normalizeError يأخذ basename فقط ولا يكشف مسار المستخدم', () => {
  const error = normalizeError(new TypeError('x is undefined'), {
    source: 'window', file: 'https://app.pages.dev/assets/index-abc.js', line: 12, col: 4,
  });
  assert.equal(error.name, 'TypeError');
  assert.equal(error.file, 'index-abc.js');
  assert.equal(error.line, 12);
  assert.equal(error.col, 4);
  assert.equal(error.source, 'window');
});

test('المُجمِّع يرسل أول ظهور وكل عشرة تكرارات فقط', () => {
  const sent = [];
  const tracker = createErrorTracker({
    report: (name, props) => sent.push({ name, props }),
    now: () => 1,
  });

  for (let i = 1; i <= 25; i += 1) tracker.capture(new Error('boom'), { line: 3 });

  assert.equal(sent.length, 3, 'الظهور الأول ثم 10 ثم 20');
  assert.equal(sent[0].name, 'error');
  assert.equal(sent[0].props.msg, 'boom');
  assert.equal(sent[0].props.count, 1);
  assert.equal(sent[1].props.count, 10);
  assert.equal(sent[2].props.count, 20);
  assert.equal(tracker.snapshot().length, 1);
});

test('المُجمِّع يفرّق بين البصمات ويحترم الحد الأقصى', () => {
  let received = 0;
  const tracker = createErrorTracker({ report: () => { received += 1; }, limit: 3 });

  tracker.capture(new Error('one'));
  tracker.capture(new Error('two'), { line: 1 });
  tracker.capture(new Error('three'));
  assert.equal(tracker.capture(new Error('four')), null, 'البصمة الرابعة لا تُرسل بعد بلوغ الحد');
  assert.equal(received, 3, 'البصمة الرابعة لا تُرسل بعد بلوغ الحد');
  assert.equal(tracker.snapshot().length, 3);
});

test('المُجمِّع يتجاهل الضجيج ولا يرسل شيئاً', () => {
  const sent = [];
  const tracker = createErrorTracker({ report: (n, p) => sent.push(p) });
  tracker.capture(new Error('ResizeObserver loop limit exceeded'));
  tracker.capture(new DOMException('aborted', 'AbortError'));
  assert.deepEqual(sent, []);
});

test('المُجمِّع لا يُسقط التطبيق إذا فشل الإرسال', () => {
  const tracker = createErrorTracker({ report: () => { throw new Error('offline'); } });
  const event = tracker.capture(new Error('boom'));
  assert.equal(event.msg, 'boom');
});

test('installErrorMonitor يربط النافذة والوعود ويمكن إزالته', () => {
  const handlers = new Map();
  const target = {
    addEventListener: (type, handler) => handlers.set(type, handler),
    removeEventListener: (type) => handlers.delete(type),
  };
  const sent = [];
  const tracker = createErrorTracker({ report: (name, props) => sent.push(props) });

  const uninstall = installErrorMonitor(target, tracker);
  assert.equal(typeof handlers.get('error'), 'function');
  assert.equal(typeof handlers.get('unhandledrejection'), 'function');

  handlers.get('error')({
    error: new Error('render failed'),
    filename: '/assets/app.js',
    lineno: 7,
    colno: 2,
  });
  handlers.get('unhandledrejection')({ reason: new Error('promise failed') });

  assert.equal(sent.length, 2);
  assert.equal(sent[0].kind, 'window');
  assert.equal(sent[0].line, 7);
  assert.equal(sent[0].src, 'app.js');
  assert.equal(sent[1].kind, 'promise');

  uninstall();
  assert.equal(handlers.has('error'), false);
});

test('التركيب مرّة واحدة فقط لا يضاعف المستمعات', () => {
  let added = 0;
  const target = {
    addEventListener: () => { added += 1; },
    removeEventListener: () => {},
  };
  const tracker = createErrorTracker();
  installErrorMonitor(target, tracker);
  installErrorMonitor(target, tracker);
  assert.equal(added, 2, 'مستمعان فقط: error و unhandledrejection');
});

test('main.jsx يثبّت المراقبة وحدود الجذر تسجّل الأخطاء القاتلة', () => {
  const main = readFileSync(join(root, 'src/main.jsx'), 'utf8');
  assert.match(main, /installErrorMonitor\(\)/);

  const boundary = readFileSync(join(root, 'src/components/RootErrorBoundary.jsx'), 'utf8');
  assert.match(boundary, /reportError\(error, \{ fatal: true/);
});
