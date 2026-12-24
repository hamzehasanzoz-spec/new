import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import { buildFollowUps } from '../src/features/chat/followUps.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('اقتراحات المتابعة تتبع وجود المصادر وتُهمل الرسائل الناقصة', () => {
  assert.deepEqual(buildFollowUps(null), []);
  assert.deepEqual(buildFollowUps({ role: 'user', content: 'سؤال' }), []);
  assert.deepEqual(buildFollowUps({ role: 'assistant', content: '   ' }), []);

  const general = buildFollowUps({ role: 'assistant', content: 'إجابة', sources: [] });
  assert.equal(general.length, 3);
  assert.ok(general.every((text) => typeof text === 'string' && text.length > 0));

  const fromFiles = buildFollowUps({ role: 'assistant', content: 'إجابة', sources: [{ title: 'ملف' }] });
  assert.equal(fromFiles.length, 3);
  assert.notDeepEqual(fromFiles, general);
  assert.ok(fromFiles.some((text) => text.includes('الملف')));
});

test('hook الدردشة يربط الاقتراحات بالإرسال ويستثني الترحيب والانتظار والخطأ', () => {
  const hook = read('src/features/chat/useChatCoach.js');
  assert.match(hook, /import \{ buildFollowUps \} from '\.\/followUps'/);
  assert.match(hook, /const sendText = async \(raw\) => \{/);
  assert.match(hook, /const sendSuggestion = \(text\) => sendText\(text\)/);
  assert.match(hook, /!loading && !chatError && lastMessage\?\.role === 'assistant'/);
  assert.match(hook, /!GREETING_TEXTS\.includes\(lastMessage\.content\)/);
  assert.match(hook, /followUps,/);
  assert.match(hook, /sendSuggestion,/);
  assert.equal((hook.match(/fetch\(/g) || []).length, 1, 'لا طلب إضافي لتوليد الاقتراحات');
});

test('واجهة الرسائل تعرض الاقتراحات كأزرار متابعة قابلة للوصول', () => {
  const messages = read('src/features/chat/ChatMessages.jsx');
  assert.match(messages, /role="group" aria-label="أسئلة متابعة مقترحة"/);
  assert.match(messages, /followUps = \[\]/);
  assert.match(messages, /onClick=\{\(\) => onSuggestion\(text\)\}/);
  assert.match(messages, /type="button"[\s\S]{0,220}onClick=\{\(\) => onSuggestion\(text\)\}/);
  assert.match(messages, /focus-visible:ring-2 focus-visible:ring-brand\/60/);
  assert.match(messages, /text-brand-ink/, 'نص الاقتراح يستخدم حبر العلامة الآمن للتباين');

  const screen = read('src/components/ChatCoach.jsx');
  assert.match(screen, /followUps=\{chat\.followUps\}/);
  assert.match(screen, /onSuggestion=\{chat\.sendSuggestion\}/);
});
