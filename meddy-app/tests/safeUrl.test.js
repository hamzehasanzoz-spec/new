import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeExternalUrl } from '../src/lib/safeUrl.js';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('safeExternalUrl يسمح بالبروتوكولات الآمنة والمسارات النسبية', () => {
  assert.equal(safeExternalUrl('https://example.com/path?q=1#x'), 'https://example.com/path?q=1#x');
  assert.equal(safeExternalUrl('http://example.com'), 'http://example.com');
  assert.equal(safeExternalUrl('mailto:hello@example.com'), 'mailto:hello@example.com');
  assert.equal(safeExternalUrl('/learn/step-1'), '/learn/step-1');
  assert.equal(safeExternalUrl('  https://example.com  '), 'https://example.com');
});

test('safeExternalUrl يرفض javascript/data/vbscript والمحارف المخفية والروابط الملتبسة', () => {
  const dangerous = [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '//evil.example',
    '\\\\evil.example\\share',
    'https://example.com\\@evil.example',
    '',
    '   ',
    null,
    undefined,
    123,
    {},
  ];
  for (const raw of dangerous) {
    assert.equal(safeExternalUrl(raw), '', `يجب رفض: ${String(raw)}`);
  }
});

test('MarkdownLite يمرّر الروابط عبر safeExternalUrl ويضيف nofollow', () => {
  const src = safeRead(join(root, 'src/components/ui/MarkdownLite.jsx'));
  assert.match(src, /import \{ safeExternalUrl \} from '\.\.\/\.\.\/lib\/safeUrl'/);
  assert.match(src, /const href = safeExternalUrl\(linkMatch\[2\]\)/);
  assert.match(src, /if \(!href\) return linkMatch\[1\]/);
  assert.match(src, /rel="noopener noreferrer nofollow"/);
  assert.equal(/href=\{linkMatch\[2\]\}/.test(src), false, 'لا يمرّر الرابط الخام');
});
