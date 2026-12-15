import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');

test('عنوان المستند يأتي من نفس قاموس الشريط لا من نسخة ثانية', () => {
  const app = read('src/App.jsx');
  assert.equal(app.includes('PAGE_TITLES'), false, 'لا خريطة عناوين مكرّرة');
  assert.match(app, /const TAB_KEYS = new Set\(\[/);
  assert.match(app, /t\('nav\.' \+ activeTab\)/);
  assert.match(app, /TAB_KEYS\.has\(activeTab\)/);
});

test('اسم تبويب المحادثة واحد في الأسماء والعناوين', () => {
  const dict = read('src/lib/i18n.js');
  assert.match(dict, /'nav\.chat': 'المدرّب'/);
  assert.equal(/PAGE_TITLES[\s\S]{0,200}الدردشة/.test(read('src/App.jsx')), false);
});

test('لا تسمية قديمة «الدردشة الذكية» في واجهة الطالب', () => {
  const conversations = read('src/components/MyConversations.jsx');
  assert.match(conversations, /ابدأ محادثة جديدة مع المدرّب\./);
  assert.equal(conversations.includes('الدردشة الذكية'), false);
});

test('pdfExport يصدّر ما تستورده الشاشة فقط ولا يسمّي الامتحان «اختبار»', () => {
  const pdf = read('src/lib/pdfExport.js');
  const exports = [...pdf.matchAll(/export async function (\w+)/g)].map((m) => m[1]).sort();
  assert.deepEqual(exports, ['exportHTMLToPDF', 'exportWrongAnswersPDF']);
  assert.equal(pdf.includes('اختبار'), false);
});
