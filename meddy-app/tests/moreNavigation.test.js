import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('تنقّل الجوال: أربعة تبويبات رئيسية + زر «المزيد» يفتح أدوات الدراسة', () => {
  const nav = read('src/components/ui/Navigation.jsx');
  assert.match(nav, /import MoreSheet from '\.\/MoreSheet'/);
  assert.match(nav, /const MAIN_TABS = \[[\s\S]*?'dashboard'[\s\S]*?'learn'[\s\S]*?'practice'[\s\S]*?'profile'[\s\S]*?\];/);
  assert.match(nav, /const MORE_TAB = \{ id: 'more', label: 'المزيد', icon: LayoutGrid/);
  assert.match(nav, /<NavItem[\s\S]{0,180}tab=\{MORE_TAB\}[\s\S]{0,120}isMore/);
  assert.match(nav, /<MoreSheet[\s\S]{0,160}tabs=\{studyTabs\}/);
  assert.match(nav, /onSignOut=\{onSignOut \?/, 'تسجيل الخروج متاح من الجوال');
  assert.match(nav, /aria-haspopup=\{isMore \? 'dialog' : undefined\}/);
  assert.match(nav, /aria-controls=\{isMore && expanded \? 'more-sheet' : undefined\}/);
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
