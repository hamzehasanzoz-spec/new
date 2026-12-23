import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('حسابي ثلاثة تبويبات حقيقية بصلات tabpanel صحيحة', () => {
  const src = read('src/components/Profile.jsx');
  assert.match(src, /<SegmentedTabs/);
  assert.match(src, /idBase="profile"/);
  assert.match(src, /ariaLabel="أقسام حسابي"/);
  assert.match(src, /role="tabpanel"/);
  assert.match(src, /aria-labelledby=\{`profile-tab-\$\{tab\}`\}/);
  assert.match(src, /panelId: 'profile-panel-academic'/);
  assert.match(src, /panelId: 'profile-panel-settings'/);
  assert.match(src, /panelId: 'profile-panel-data'/);
  assert.match(src, /<ProfileIdentity/);
  assert.match(src, /<AcademicRecords/);
  assert.match(src, /<ProfileSettings/);
  assert.match(src, /<ProfileData/);
  assert.equal(src.includes('Disclosure'), false, 'الإعدادات لم تعد مخفية خلف عنصر واحد');
  assert.equal(/description=/.test(src), false, 'لا وصف تحت عنوان حسابي');
  assert.match(src, /variant="outline"[\s\S]{0,320}تعديل البيانات/, 'تعديل البيانات إجراء ثانوي لا أساسي');
  assert.equal(/variant=\{editing/.test(src), false, 'لا زر أساسي في الرأس');

  const tabs = read('src/components/ui/SegmentedTabs.jsx');
  assert.match(tabs, /aria-controls=\{it\.panelId \|\| undefined\}/, 'التبويب يشير إلى لوحته');
  assert.match(tabs, /aria-label=\{ariaLabel\}/, 'اسم مجموعة التبويبات');
});

test('بطاقة الهوية تعدّل عبر نموذج حقيقي وتعلن الحفظ والخطأ', () => {
  const src = read('src/features/profile/ProfileIdentity.jsx');
  assert.match(src, /<form/);
  assert.match(src, /type="submit"/);
  assert.match(src, /full_name\.trim\(\)/);
  assert.match(src, /toast\.success\('حُفظت بياناتك'\)/);
  assert.match(src, /role="alert"/);
  assert.match(src, /from\('profiles'\)/);
  assert.match(src, /\.eq\('id', session\.user\.id\)/);
  assert.match(src, /size=\{64\}/, 'صورة أصغر تُبقي التبويبات فوق الطية');
  assert.match(src, /flex items-center gap-4/, 'بطاقة الهوية صف واحد حتى على الجوال');

  const avatar = read('src/components/Avatar.jsx');
  assert.equal(/background: 'var\(--primary\)'/.test(avatar), false, 'زر رفع الصورة هادئ لا ينافس الإجراء الأساسي');
});

test('السجل الأكاديمي يحمّل محلياً ويتحقق من العلامات بلا إخفاء الصفحة', () => {
  const src = read('src/features/profile/AcademicRecords.jsx');
  assert.match(src, /role="status"/);
  assert.match(src, /إعادة المحاولة/);
  assert.match(src, /العلامة بين 0 و100/);
  assert.match(src, /min="0"/);
  assert.match(src, /max="100"/);
  assert.match(src, /aria-expanded=\{showAdd\}/);
  assert.match(src, /aria-controls="academic-grade-form"/);
  assert.equal(/import EmptyState/.test(src), false, 'الحالة الفارغة سطر رفيع بلا بطاقة كبيرة');
  assert.match(src, /لا توجد علامات مضافة بعد\./);
  const profile = read('src/components/Profile.jsx');
  assert.equal(/loading && grades\.length === 0/.test(profile), false, 'لا استبدال للصفحة كلها أثناء الحفظ');
});

test('إعدادات الحساب تقسم الأقسام وتعلن نموذج كلمة المرور', () => {
  const src = read('src/features/profile/ProfileSettings.jsx');
  assert.match(src, /aria-expanded=\{showPasswordForm\}/);
  assert.match(src, /aria-controls="profile-password-form"/);
  assert.match(src, /<PushToggle userId=\{session\?\.user\?\.id\}/);
  assert.match(src, /id="profile-password-form"/);
  assert.match(src, /toast\.success\('تم تحديث كلمة المرور'\)/);
});

test('بياناتي تجمع المزامنة والنسخة الاحتياطية وإعادة الضبط', () => {
  const src = read('src/features/profile/ProfileData.jsx');
  assert.match(src, /flushLessonQueue/);
  assert.match(src, /exportLocalData/);
  assert.match(src, /parseExport/);
  assert.match(src, /resetLocalProgress/);
  assert.match(src, /confirmDialog/);
  assert.match(src, /role="status"/);
  assert.equal(src.includes('صدّر نسخة أولاً'), false, 'نصوص إعادة الضبط مختصرة');
  assert.match(src, /تنزيل نسخة احتياطية/);
});
