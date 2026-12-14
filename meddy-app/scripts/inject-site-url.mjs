// inject-site-url.mjs — يستبدل %SITE_URL% في ملفات dist بعد البناء.
//
// سبب الوجود: الرابط المطلق للموقع (canonical، og:url، خريطة الموقع، robots)
// يجب أن يكون نطاقاً حقيقياً، والتطبيق انتقل من نطاق Vercel القديم إلى Cloudflare
// Pages. كتابة النطاق يدوياً في خمسة ملفات تعني أن أول انتقال قادم سيترك روابط
// ميتة في المشاركات ومحركات البحث. هنا النطاق يأتي من SITE_URL وقت البناء،
// والملفّات المصدرية تحمل نطاقاً محجوزاً واحداً (‎.invalid‎) يُستبدل بالكامل.
//
// لماذا لا نستخدم %SITE_URL%؟ لأن Vite يفكّ ترميز URLs داخل HTML ويرفض أي
// علامة % غير صالحة («URI malformed»)، فنستخدم رابطاً صحيح البنية بدلاً منها.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const DEFAULT_SITE_URL = 'https://meddy-buddy.pages.dev';
export const TOKEN = 'https://site-url.invalid';
const TEXT_FILES = /\.(html|xml|txt|webmanifest)$/i;

/** يعيد رابطاً بلا شرطة أخيرة، أو null إن لم يكن http(s) صالحاً. */
export function normalizeSiteUrl(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(value)) return null;
  return value;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (TEXT_FILES.test(name)) files.push(full);
  }
  return files;
}

/**
 * يستبدل الرمز في كل ملفات النص داخل مجلد البناء.
 * يعيد { siteUrl, files } حيث files هي الملفات التي تغيّرت فعلاً.
 * إن كان الرابط غير صالح لا يلمس شيئاً ويعيد files فارغة، فلا نكتب رابطاً مكسوراً.
 */
export function injectSiteUrl(dir, siteUrl = DEFAULT_SITE_URL) {
  const normalized = normalizeSiteUrl(siteUrl);
  if (!normalized || !existsSync(dir)) return { siteUrl: normalized, files: [] };

  const changed = [];
  for (const file of walk(dir)) {
    const text = readFileSync(file, 'utf8');
    if (!text.includes(TOKEN)) continue;
    writeFileSync(file, text.split(TOKEN).join(normalized), 'utf8');
    changed.push(file);
  }
  return { siteUrl: normalized, files: changed };
}

// التشغيل المباشر: node scripts/inject-site-url.mjs [dist]
const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const dir = process.argv[2] || 'dist';
  const { siteUrl, files } = injectSiteUrl(dir, process.env.SITE_URL || DEFAULT_SITE_URL);
  if (!siteUrl) {
    console.error(`SITE_URL غير صالح: ${process.env.SITE_URL}`);
    process.exit(1);
  }
  console.log(`✓ رابط الموقع: ${siteUrl} (${files.length} ملفاً)`);
}
