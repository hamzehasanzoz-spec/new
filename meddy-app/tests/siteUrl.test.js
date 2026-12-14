import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import {
  injectSiteUrl, normalizeSiteUrl, DEFAULT_SITE_URL, TOKEN,
} from '../scripts/inject-site-url.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('normalizeSiteUrl يقبل https ويرفض ما ليس رابطاً', () => {
  assert.equal(normalizeSiteUrl('https://meddy.example/'), 'https://meddy.example');
  assert.equal(normalizeSiteUrl(' http://localhost:8788 '), 'http://localhost:8788');
  assert.equal(normalizeSiteUrl('meddy.example'), null);
  assert.equal(normalizeSiteUrl('javascript:alert(1)'), null);
  assert.equal(normalizeSiteUrl(''), null);
  assert.equal(normalizeSiteUrl(undefined), null);
});

test('injectSiteUrl يستبدل الرمز في html وxml وtxt فقط', () => {
  const dir = mkdtempSync(join(tmpdir(), 'meddy-site-'));
  try {
    mkdirSync(join(dir, 'nested'));
    writeFileSync(join(dir, 'index.html'), `<link rel="canonical" href="${TOKEN}/" />`);
    writeFileSync(join(dir, 'nested', 'sitemap.xml'), `<loc>${TOKEN}/privacy.html</loc>`);
    writeFileSync(join(dir, 'robots.txt'), `Sitemap: ${TOKEN}/sitemap.xml`);
    writeFileSync(join(dir, 'asset.bin'), TOKEN);

    const result = injectSiteUrl(dir, 'https://meddy-buddy.pages.dev/');

    assert.equal(result.siteUrl, 'https://meddy-buddy.pages.dev');
    assert.equal(result.files.length, 3);
    assert.match(readFileSync(join(dir, 'index.html'), 'utf8'), /https:\/\/meddy-buddy\.pages\.dev\//);
    assert.match(readFileSync(join(dir, 'nested', 'sitemap.xml'), 'utf8'), /^<loc>https:\/\/meddy-buddy\.pages\.dev\/privacy\.html/);
    assert.match(readFileSync(join(dir, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/meddy-buddy\.pages\.dev\/sitemap\.xml/);
    assert.equal(readFileSync(join(dir, 'asset.bin'), 'utf8'), TOKEN, 'لا نلمس الملفات الثنائية');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('رابط غير صالح لا يكتب شيئاً', () => {
  const dir = mkdtempSync(join(tmpdir(), 'meddy-site-'));
  try {
    writeFileSync(join(dir, 'index.html'), TOKEN);
    const result = injectSiteUrl(dir, 'not a url');
    assert.equal(result.siteUrl, null);
    assert.deepEqual(result.files, []);
    assert.equal(readFileSync(join(dir, 'index.html'), 'utf8'), TOKEN);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('المصدر لا يحمل نطاقاً قديماً بل نطاقاً محجوزاً واحداً', () => {
  assert.match(read('index.html'), /rel="canonical" href="https:\/\/site-url\.invalid\/"/);
  assert.match(read('index.html'), /og:url" content="https:\/\/site-url\.invalid\/"/);
  assert.match(read('public/robots.txt'), /Sitemap: https:\/\/site-url\.invalid\/sitemap\.xml/);
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/site-url\.invalid\/<\/loc>/);
  assert.equal(/vercel\.app/.test(read('index.html')), false);
  assert.equal(/vercel\.app/.test(read('public/robots.txt')), false);
  assert.equal(/vercel\.app/.test(read('public/sitemap.xml')), false);
  assert.equal(DEFAULT_SITE_URL, 'https://meddy-buddy.pages.dev');
  assert.equal(TOKEN, 'https://site-url.invalid');
  assert.equal(/%(SITE_URL|[A-Z])/.test(read('index.html')), false, 'لا رموز % تكسر Vite');
});

test('البناء والنشر يستدعيان الحقن، والنشر يقبل نطاقاً من متغيرات المستودع', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.scripts.build, /inject-site-url\.mjs/);
  assert.match(pkg.scripts.verify, /inject-site-url\.mjs/);

  const deploy = readFileSync(join(root, '..', '.github', 'workflows', 'deploy-pages.yml'), 'utf8');
  assert.match(deploy, /SITE_URL: \$\{\{ vars\.SITE_URL/);
  assert.match(deploy, /run: npm run build/);

  const ci = readFileSync(join(root, '..', '.github', 'workflows', 'ci.yml'), 'utf8');
  assert.match(ci, /run: npm run build/);
});
