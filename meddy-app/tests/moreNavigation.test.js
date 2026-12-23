import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('تنقّل الجوال: خمسة تبويبات رئيسية بينها «المدرّب»، وأدوات الدراسة في درج «المزيد»', () => {
  const nav = read('src/components/ui/Navigation.jsx');
  assert.equal(
    /import MoreSheet/.test(nav),
    false,
    'درج المزيد انتقل إلى رأس الجوال في AppLayout',
  );
  assert.match(
    nav,
    /const MAIN_TABS = \[[\s\S]*?'dashboard'[\s\S]*?'learn'[\s\S]*?'chat'[\s\S]*?'practice'[\s\S]*?'profile'[\s\S]*?\];/,
    'المدرّب تبويب رئيسي ثالث بين تعلّم وتدرّب',
  );
  const studyBlock = nav.slice(nav.indexOf('const STUDY_TABS'), nav.indexOf('export function getStudyTabs'));
  assert.equal(/'chat'/.test(studyBlock), false, 'المدرّب لم يعد مكرراً في أدوات الدراسة');
  assert.match(studyBlock, /'my-chats'[\s\S]*?'files'[\s\S]*?'exam'[\s\S]*?'bank'[\s\S]*?'weekly'[\s\S]*?'insights'/);
  assert.match(nav, /export function getStudyTabs\(isAdmin = false\)/);
  assert.match(nav, /MAIN_TABS\.map\(\(tab\) => \([\s\S]{0,160}<NavItem/, 'الشريط السفلي يعرض التبويبات الخمسة');
});

test('رأس الجوال: زر «المزيد» يفتح الدرج بجانب مبدّل السمة', () => {
  const layout = read('src/features/app/AppLayout.jsx');
  assert.match(layout, /import Navigation, \{ getStudyTabs \} from '\.\.\/\.\.\/components\/ui\/Navigation'/);
  assert.match(layout, /import MoreSheet from '\.\.\/\.\.\/components\/ui\/MoreSheet'/);
  assert.match(layout, /const \[moreOpen, setMoreOpen\] = useState\(false\)/);
  assert.match(layout, /const studyTabs = getStudyTabs\(profile\?\.role === 'admin'\)/);
  assert.match(layout, /useEffect\(\(\) => \{ setMoreOpen\(false\); \}, \[activeTab\]\)/);
  assert.match(layout, /useEffect\(\(\) => \{ if \(!isMobile\) setMoreOpen\(false\); \}, \[isMobile\]\)/);
  assert.match(layout, /onClick=\{\(\) => setMoreOpen\(true\)\}/);
  assert.match(layout, /aria-haspopup="dialog"/);
  assert.match(layout, /aria-expanded=\{moreOpen\}/);
  assert.match(layout, /aria-controls=\{moreOpen \? 'more-sheet' : undefined\}/);
  assert.match(layout, /aria-label=\{t\('nav\.more'\)\}/);
  assert.match(layout, /<MoreSheet[\s\S]{0,160}open=\{moreOpen\}[\s\S]{0,160}tabs=\{studyTabs\}/);
  assert.match(layout, /onSignOut=\{onSignOut \?/, 'تسجيل الخروج متاح من الجوال');
  const header = layout.slice(layout.indexOf('sticky top-0'), layout.indexOf('<ActiveWorkBanner', layout.indexOf('sticky top-0')));
  assert.match(header, /t\('nav\.more'\)[\s\S]{0,600}<ThemeToggle variant="icon" \/>/, 'زر المزيد قبل مبدّل السمة');
});

test('درج «المزيد» حوار متاح: فخ تركيز وEscape وعنوان مربوط ومساحة آمنة', () => {
  const sheet = read('src/components/ui/MoreSheet.jsx');
  assert.match(sheet, /useDialogA11y\(open, onClose\)/);
  assert.match(sheet, /role="dialog"/);
  assert.match(sheet, /aria-modal="true"/);
  assert.match(sheet, /aria-labelledby="more-sheet-title"/);
  assert.match(sheet, /id="more-sheet-title"/);
  assert.match(sheet, /id="more-sheet"/);
  assert.match(sheet, /aria-label="إغلاق القائمة"/);
  assert.match(sheet, /safe-area-inset-bottom/);
  assert.match(sheet, /aria-current=\{active \? 'page' : undefined\}/);
  assert.match(sheet, /t\('nav\.' \+ tab\.id\)/);
  assert.match(sheet, /onSelect\(tab\.id\)/);
  assert.match(sheet, /تسجيل الخروج/);
});

test('مفتاح «المزيد» موجود في القاموس بالعربية والإنجليزية', () => {
  const i18n = read('src/lib/i18n.js');
  assert.match(i18n, /'nav\.more': 'المزيد'/);
  assert.match(i18n, /'nav\.more': 'More'/);
});
