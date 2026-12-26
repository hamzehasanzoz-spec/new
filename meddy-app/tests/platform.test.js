import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FALLBACK_SITE_ORIGIN,
  normalizeSiteOrigin,
  isNativePlatform,
  getSiteOrigin,
  siteUrl,
} from '../src/lib/platform.js';
import {
  normalizeApiBase,
  resolveApiBase,
  apiUrl,
  isCrossOriginUrl,
} from '../src/lib/api.js';

/* ── platform.js ──────────────────────────────────────────────────────────── */
test('normalizeSiteOrigin يقبل أصل http(s) صالحاً ويرفض المسارات والمخططات الأخرى', () => {
  assert.equal(normalizeSiteOrigin('https://meddy.app/'), 'https://meddy.app');
  assert.equal(normalizeSiteOrigin('  http://localhost:5173/ '), 'http://localhost:5173');
  assert.equal(normalizeSiteOrigin('https://meddy.app/path'), null);
  assert.equal(normalizeSiteOrigin('javascript:alert(1)'), null);
  assert.equal(normalizeSiteOrigin(''), null);
  assert.equal(normalizeSiteOrigin(null), null);
});

test('isNativePlatform يقرأ Capacitor.isNativePlatform فقط ويتحمّل غيابه', () => {
  assert.equal(isNativePlatform({}), false);
  assert.equal(isNativePlatform({ Capacitor: {} }), false);
  assert.equal(isNativePlatform({ Capacitor: { isNativePlatform: () => true } }), true);
  assert.equal(isNativePlatform({ Capacitor: { isNativePlatform: () => false } }), false);
  assert.equal(isNativePlatform({
    Capacitor: { isNativePlatform: () => { throw new Error('boom'); } },
  }), false);
});

test('getSiteOrigin: الويب يستخدم أصل الصفحة والتطبيق يستخدم النطاق العام', () => {
  const web = { location: { origin: 'https://meddy.app' } };
  assert.equal(getSiteOrigin({ native: false, scope: web, configured: null }), 'https://meddy.app');
  // داخل Capacitor أصل WebView هو https://localhost فلا نستخدمه في الروابط العامة
  assert.equal(
    getSiteOrigin({ native: true, scope: web, configured: null }),
    FALLBACK_SITE_ORIGIN,
  );
  assert.equal(
    getSiteOrigin({ native: true, configured: 'https://app.meddy.app' }),
    'https://app.meddy.app',
  );
  // أصل غير صالح على الويب يرجع للنطاق الافتراضي/المضبوط
  assert.equal(
    getSiteOrigin({ native: false, scope: { location: { origin: 'file://' } }, configured: null }),
    FALLBACK_SITE_ORIGIN,
  );
  assert.equal(
    getSiteOrigin({ native: false, scope: {}, configured: 'https://cdn.meddy.app' }),
    'https://cdn.meddy.app',
  );
});

test('siteUrl يبني روابط مطلقة على الموقع العام ويترك الروابط المطلقة كما هي', () => {
  const options = { native: true, configured: 'https://meddy.app' };
  assert.equal(siteUrl('/', options), 'https://meddy.app/');
  assert.equal(siteUrl('/privacy.html', options), 'https://meddy.app/privacy.html');
  assert.equal(siteUrl('privacy.html', options), 'https://meddy.app/privacy.html');
  assert.equal(siteUrl('https://other.test/x', options), 'https://other.test/x');
});

/* ── api.js ───────────────────────────────────────────────────────────────── */
test('normalizeApiBase يقبل المسار النسبي والأصل المطلق ويرفض غير http(s)', () => {
  assert.equal(normalizeApiBase('/api/'), '/api');
  assert.equal(normalizeApiBase(' https://api.meddy.app/ '), 'https://api.meddy.app');
  assert.equal(normalizeApiBase('https://api.meddy.app/v1/'), 'https://api.meddy.app/v1');
  assert.equal(normalizeApiBase('//evil.test'), '');
  assert.equal(normalizeApiBase('javascript:alert(1)'), '');
  assert.equal(normalizeApiBase(''), '');
  assert.equal(normalizeApiBase(null), '');
});

test('resolveApiBase: المضبوط أولاً ثم أصل الموقع داخل التطبيق ثم مسار نسبي على الويب', () => {
  assert.equal(
    resolveApiBase({ native: true, configured: 'https://api.meddy.app', siteOrigin: 'https://meddy.app' }),
    'https://api.meddy.app',
  );
  assert.equal(
    resolveApiBase({ native: true, configured: '', siteOrigin: 'https://meddy.app' }),
    'https://meddy.app',
  );
  assert.equal(
    resolveApiBase({ native: false, configured: '', siteOrigin: 'https://meddy.app' }),
    '',
  );
  assert.equal(
    resolveApiBase({ native: false, configured: 'https://api.meddy.app', siteOrigin: 'https://meddy.app' }),
    'https://api.meddy.app',
  );
});

test('apiUrl يحوّل مسارات /api إلى روابط كاملة داخل التطبيق فقط', () => {
  assert.equal(apiUrl('/api/health', { native: false, configured: '' }), '/api/health');
  assert.equal(
    apiUrl('/api/health', { native: true, configured: '', siteOrigin: 'https://meddy.app' }),
    'https://meddy.app/api/health',
  );
  assert.equal(
    apiUrl('api/health', { native: true, configured: 'https://api.meddy.app', siteOrigin: 'https://meddy.app' }),
    'https://api.meddy.app/api/health',
  );
  assert.equal(apiUrl('https://other.test/api/health', { native: true }), 'https://other.test/api/health');
  assert.equal(apiUrl('//other.test/api', { native: true }), '//other.test/api');
});

test('isCrossOriginUrl يميّز الطلبات عبر الأصول', () => {
  assert.equal(isCrossOriginUrl('/api/analytics', 'https://meddy.app'), false);
  assert.equal(isCrossOriginUrl('https://meddy.app/api/analytics', 'https://meddy.app'), false);
  assert.equal(isCrossOriginUrl('https://meddy.app/api/analytics', 'https://localhost'), true);
  assert.equal(isCrossOriginUrl('https://meddy.app/api/analytics', undefined), true);
  assert.equal(isCrossOriginUrl('https://meddy.app/api/analytics', 'null'), true);
  assert.equal(isCrossOriginUrl('not a url', 'https://meddy.app'), false);
});
