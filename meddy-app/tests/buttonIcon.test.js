import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.jsx')) out.push(full);
  }
  return out;
}

test('MotionButton يقبل أيقونة كمكوّن أو كعنصر جاهز', () => {
  const source = read('src/components/ui/MotionButton.jsx');
  assert.match(source, /import \{ isIconComponent \} from '\.\.\/\.\.\/lib\/icons'/);
  assert.match(source, /isIconComponent\(icon\) \? React\.createElement\(icon, \{ size: 16 \}\) : icon/,
    'المكوّن الخام يُحوَّل إلى عنصر قبل الرسم');
});

function tagAt(source, start) {
  let i = start + '<Button'.length;
  let depth = 0;
  let quote = null;
  while (i < source.length) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
    } else if (ch === '>' && depth === 0) {
      return source.slice(start, i + 1);
    }
    i += 1;
  }
  return '';
}

test('لا زر يمرّر مكوّن أيقونة عارياً في icon=', () => {
  const offenders = [];
  for (const file of walk(join(root, 'src'))) {
    const source = readFileSync(file, 'utf8');
    let index = source.indexOf('<Button');
    while (index !== -1) {
      const tag = tagAt(source, index);
      if (/icon=\{[A-Z]/.test(tag)) {
        const line = source.slice(0, index).split('\n').length;
        offenders.push(`${file.slice(root.length + 1)}:${line}`);
      }
      index = source.indexOf('<Button', index + 1);
    }
  }
  assert.deepEqual(offenders, [], 'مرّر عنصراً جاهزاً: icon={<Download size={15} />}');
});
