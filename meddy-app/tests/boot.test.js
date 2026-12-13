import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('شاشة الإقلاع داخل #root كي يزيلها React عند أول رسم', () => {
  const rootStart = html.indexOf('<div id="root">');
  const rootEnd = html.indexOf('</div>', html.indexOf('</div>', rootStart) + 6);
  assert.ok(rootStart > -1, 'يوجد عنصر #root');
  assert.ok(html.indexOf('id="meddy-boot"') > rootStart, 'شاشة الإقلاع داخل #root');
  assert.ok(rootEnd > html.indexOf('id="meddy-boot"'), 'وسم الإغلاق بعدها');
});

test('شاشة الإقلاع بلا طلبات خارجية وتحترم تقليل الحركة', () => {
  const boot = html.slice(html.indexOf('<div id="meddy-boot"'), html.indexOf('</div>', html.indexOf('boot-track')) + 6);
  assert.ok(!/<img\b/i.test(boot), 'لا صور خارجية');
  assert.ok(boot.includes('<svg'), 'الشعار SVG مضمّن');
  assert.ok(html.includes('prefers-reduced-motion: reduce'));
  assert.ok(/boot-bar[^}]*animation: none/s.test(html), 'الحركة تتوقف عند الطلب');
});

test('بديل لمن عطّل JavaScript', () => {
  assert.ok(html.includes('<noscript>'));
  assert.ok(/JavaScript/.test(html));
});

test('منفذ العرض يفعّل المناطق الآمنة للشاشات المنحوتة', () => {
  assert.ok(/name="viewport"[^>]*viewport-fit=cover/.test(html));
});

test('تفضيل تقليل الحركة يُطبَّق قبل رسم شاشة الإقلاع', () => {
  assert.ok(html.includes("localStorage.getItem('meddy_reduce_motion_v1')"));
  assert.ok(html.indexOf("meddy_reduce_motion_v1") < html.indexOf('id="meddy-boot"'));
});
