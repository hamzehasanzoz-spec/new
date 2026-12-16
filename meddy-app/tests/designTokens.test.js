import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('قيم الظل تستخدم وحدات صالحة فلا يُهمَل shadow-elevated', () => {
  for (const rel of ['src/index.css', 'tailwind.config.js']) {
    const text = safeRead(join(root, rel));
    const shadows = text.match(/box-shadow:[^;]+;|'elevated':[^,\n]+/g) || [];
    assert.ok(shadows.length > 0, `${rel} يعرّف ظلاً`);
    for (const decl of shadows) {
      // إزاحة بلا وحدة (مثل -10) تجعل المتصفح يتجاهل الظل كله.
      assert.equal(/(?:^|[\s(])-?\d+\s+(?:rgb|rgba)/.test(decl), false, `${rel}: ${decl}`);
    }
    assert.match(text, /(?:-10px|box-shadow:[^;]*-10px)[\s\S]{0,60}?/, `${rel} يحتوي إزاحة -10px`);
  }
});
