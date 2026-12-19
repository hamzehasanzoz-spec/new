import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('شريط سطح المكتب دائم والتخطيط يخصص له مساحة في RTL', () => {
  const app = read('src/features/app/AppLayout.jsx');
  assert.match(app, /useMediaQuery\('\(min-width: 1280px\)'\)/);
  assert.match(app, /const railCollapsed = !isWide \|\| collapsedDesktop;/);
  assert.match(app, /const railWidth = railCollapsed \? 76 : 248;/);
  assert.match(app, /paddingRight: `\$\{railWidth\}px`/);
  assert.match(app, /canCollapse=\{isWide\}/);
  assert.match(app, /utilities=\{<ThemeToggle variant="icon" \/>\}/, 'مبدّل الثيم داخل الشريط');
  assert.equal(/paddingRight: collapsedDesktop/.test(app), false, 'لا مساحة قديمة متبقية');

  const nav = read('src/components/ui/Navigation.jsx');
  assert.match(nav, /id="desktop-rail"/);
  assert.match(nav, /aria-current=\{isActive \? 'page' : undefined\}/);
  assert.match(nav, /role="group" aria-label=\{label\}/);
  assert.match(nav, /<Logo size=\{30\} showText=\{!collapsed\} \/>/);
});
