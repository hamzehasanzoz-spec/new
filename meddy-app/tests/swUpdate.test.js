import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { watchRegistration, UPDATE_EVENT } from '../src/lib/swUpdate.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function emitter() {
  const handlers = new Map();
  return {
    handlers,
    addEventListener(type, fn) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      handlers.set(type, (handlers.get(type) || []).filter((item) => item !== fn));
    },
    emit(type, event) {
      for (const fn of [...(handlers.get(type) || [])]) fn(event);
    },
  };
}

function makeWorker(state = 'installing') {
  const worker = emitter();
  worker.state = state;
  worker.posted = [];
  worker.postMessage = (message) => worker.posted.push(message);
  worker.install = (nextState) => {
    worker.state = nextState;
    worker.emit('statechange');
  };
  return worker;
}

function makeRegistration() {
  const registration = emitter();
  registration.installing = null;
  registration.waiting = null;
  registration.updates = 0;
  registration.update = async () => { registration.updates += 1; };
  return registration;
}

function setup({ controller = 'old' } = {}) {
  const registration = makeRegistration();
  const container = emitter();
  container.controller = controller;
  const updates = [];
  const reloads = [];
  const watcher = watchRegistration(registration, {
    container,
    onUpdate: (apply) => updates.push(apply),
    reload: () => reloads.push(Date.now()),
    setIntervalFn: null,
  });
  return { registration, container, updates, reloads, watcher };
}

test('نسخة جديدة فوق نسخة عاملة تُعلَن مرة واحدة', () => {
  const { registration, updates } = setup();
  const worker = makeWorker();
  registration.installing = worker;
  registration.emit('updatefound');

  worker.install('installed');
  worker.install('installed');
  assert.equal(updates.length, 1, 'لا نكرر الإعلان');
  assert.equal(typeof updates[0], 'function');
});

test('أول تثبيت لا يُزعج الطالب', () => {
  const { registration, updates } = setup({ controller: null });
  const worker = makeWorker();
  registration.installing = worker;
  registration.emit('updatefound');
  worker.install('installed');
  assert.equal(updates.length, 0);
});

test('التحديث ينتظر موافقة الطالب ثم يعيد التحميل بعد controllerchange', () => {
  const { registration, container, updates, reloads, watcher } = setup();
  const waiting = makeWorker('installed');
  registration.waiting = waiting;

  watcher.applyUpdate();
  assert.deepEqual(waiting.posted, ['SKIP_WAITING']);
  assert.equal(reloads.length, 0, 'لا إعادة تحميل قبل تفعيل النسخة');

  container.emit('controllerchange');
  assert.equal(reloads.length, 1);
});

test('controllerchange بلا طلب تحديث لا يعيد التحميل', () => {
  const { container, reloads } = setup();
  container.emit('controllerchange');
  assert.equal(reloads.length, 0);
});

test('بلا نسخة منتظرة يُعاد التحميل مباشرة', () => {
  const { reloads, watcher } = setup();
  watcher.applyUpdate();
  assert.equal(reloads.length, 1);
});

test('stop يزيل المستمعات تماماً', () => {
  const { registration, container, updates, watcher } = setup();
  const worker = makeWorker();
  registration.installing = worker;
  watcher.stop();

  registration.emit('updatefound');
  worker.install('installed');
  container.emit('controllerchange');

  assert.equal(updates.length, 0);
  assert.equal((registration.handlers.get('updatefound') || []).length, 0);
  assert.equal((container.handlers.get('controllerchange') || []).length, 0);
});

test('sw.js نفسه ينتظر الأمر بدل skipWaiting التلقائي', () => {
  const sw = readFileSync(join(root, 'public/sw.js'), 'utf8');
  const installBlock = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
  assert.doesNotMatch(installBlock, /self\.skipWaiting\(\)/, 'لا تفعيل تلقائي أثناء install');
  assert.match(sw, /e\.data === 'SKIP_WAITING'[\s\S]*skipWaiting/);
  assert.match(sw, /const VERSION = 'v7'/);
  assert.match(sw, /if \(res && res\.ok\) cachePut\(req, res\.clone\(\)\)/, 'لا يخزّن استجابة تنقل فاشلة');
  assert.equal(/cachePut\(req, res\.clone\(\)\); return res;/.test(sw), false, 'لا يخزّن أي استجابة تنقل بلا فحص');
});

test('التطبيق يعلن التحديث عبر شريط قابل للوصول بدل تفعيله بصمت', () => {
  const main = readFileSync(join(root, 'src/main.jsx'), 'utf8');
  assert.match(main, /registerServiceWorker\(\{/);
  assert.match(main, /UPDATE_EVENT/);
  assert.match(main, /<UpdateBanner \/>/);
  assert.equal(main.includes("navigator.serviceWorker.register('/sw.js')"), false, 'التسجيل انتقل إلى swUpdate');

  const banner = readFileSync(join(root, 'src/components/UpdateBanner.jsx'), 'utf8');
  assert.match(banner, /addEventListener\(UPDATE_EVENT/);
  assert.match(banner, /role="status"/);
  assert.match(banner, /aria-live="polite"/);
  assert.match(banner, /تأجيل التحديث/);
});
