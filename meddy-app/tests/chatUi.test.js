import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('المدرّب منسّق رفيع يوزّع الواجهة على مكوّنات والمنطق في hook', () => {
  const src = read('src/components/ChatCoach.jsx');
  assert.equal(src.includes("from '../lib/supabase'"), false, 'لا جلب مباشر داخل الشاشة');
  assert.equal(src.includes('/api/langgraph'), false, 'الطلب في hook لا في الشاشة');
  assert.match(src, /useChatCoach\(\{ session, profile, addToast \}\)/);
  for (const mod of ['ChatSidebar', 'ChatHeader', 'ChatMessages', 'ChatComposer']) {
    assert.match(src, new RegExp(`<${mod}\\b`), `يستخدم ${mod}`);
  }
  assert.ok(src.split('\n').length < 110, 'الشاشة بقيت قصيرة');
});

test('hook الدردشة يرسل السياق والتاريخ ويتلقّى البث ويحفظ الرسائل ويعيد المحاولة', () => {
  const hook = read('src/features/chat/useChatCoach.js');
  assert.match(hook, /import \{ buildConversationHistory, buildStudentContext, consumeCoachStream \} from '\.\.\/\.\.\/lib\/coachStream'/);
  assert.match(hook, /createConversation\(userId, title\)/);
  assert.match(hook, /loadMessages\(id\)/);
  assert.match(hook, /saveMessage\(currentConvId, 'user', text\)/);
  assert.match(hook, /saveMessage\(convId, 'assistant', assistantText\)/);
  assert.match(hook, /buildConversationHistory\(messages, \{ skip: GREETING_TEXTS \}\)/);
  assert.match(hook, /lastHistoryRef\.current = history/);
  assert.match(hook, /context: buildStudentContext\(profileRef\.current\)/);
  assert.match(hook, /history,/);
  assert.match(hook, /stream: true/);
  assert.match(hook, /consumeCoachStream\(res, \{/);
  assert.match(hook, /fetch\(apiUrl\('\/api\/langgraph'\)/);
  assert.match(hook, /const retryLast = \(\) => \{/);
  assert.match(hook, /requestAnswer\(pending, conversationId, lastHistoryRef\.current\)/);
  assert.match(hook, /setPending\(text\)/);
  assert.match(hook, /setPending\(null\)/);
  assert.match(hook, /consumeAskCoach\(\)/);
  assert.match(hook, /coachMascotAPI\.talking\(\)/);
  assert.match(hook, /updateLastAssistant\(assistantText, result\.meta\)/);
  assert.match(hook, /Authorization: `Bearer \$\{freshSession\.access_token\}`/, 'التوكن في ترويسة Authorization');
  assert.equal(/accessToken:/.test(hook), false, 'لا يُرسل التوكن داخل جسم الطلب');
  assert.equal(hook.includes('err.message'), false, 'لا نص خطأ خام');
});

test('سجل المحادثات درج حوار على الجوال وقائمة مفاتيح قابلة للوصول', () => {
  const src = read('src/features/chat/ChatSidebar.jsx');
  assert.match(src, /useDialogA11y\(isMobile, onClose\)/);
  assert.match(src, /role=\{isMobile \? 'dialog' : undefined\}/);
  assert.match(src, /aria-modal=\{isMobile \? 'true' : undefined\}/);
  assert.match(src, /aria-labelledby=\{isMobile \? 'coach-conversations-title' : undefined\}/);
  assert.match(src, /<button[\s\S]{0,220}type="button"[\s\S]{0,220}onClick=\{\(\) => onSelect\(conv\.id\)\}/);
  assert.match(src, /aria-current=\{active \? 'true' : undefined\}/);
  assert.match(src, /<EmptyState/);
  assert.match(src, /aria-label="بحث في المحادثات"/);
  assert.equal(/MEDDY BUDDY/.test(src), false, 'لا تكرار للاسم التجاري داخل السجل');
});

test('مكوّن الإدخال يعلن الحقل وعمق الإجابة وسياق سؤال الجلسة', () => {
  const src = read('src/features/chat/ChatComposer.jsx');
  assert.match(src, /aria-label="اكتب سؤالك للمدرّب"/);
  assert.match(src, /Enter للإرسال · Shift\+Enter لسطر جديد/);
  assert.match(src, /aria-expanded=\{depthOpen\}/);
  assert.match(src, /DEPTH_LABELS/);
  assert.match(src, /onClearAskContext/);
  assert.match(src, /aria-label="إلغاء سؤال الجلسة"/);
  assert.match(src, /disabled=\{loading \|\| !input\.trim\(\)\}/);
  assert.match(src, /hidden[^"]*sm:inline">Enter للإرسال/, 'تلميح لوحة المفاتيح لسطح المكتب فقط');
});

test('رأس الدردشة هادئ: لا رسالة نجاح عابرة ولا تكرار للحالة', () => {
  const src = read('src/features/chat/ChatHeader.jsx');
  assert.equal(/رد بنجاح/.test(src), false, 'لا شارة نجاح عابرة');
  assert.equal(/lastStatus/.test(src), false, 'الرأس لا يحتاج حالة إضافية');
  assert.match(src, /h-14/, 'رأس أقصر يترك مساحة للرسائل');
});

test('نافذة الرسائل تمرّر نفسها فقط وتعرض الخطأ والتحميل بحالات واضحة', () => {
  const src = read('src/features/chat/ChatMessages.jsx');
  assert.match(src, /el\.scrollTo\(\{ top: el\.scrollHeight, behavior: scrollBehavior\(\) \}\)/);
  assert.equal(/behavior:\s*'smooth'/.test(src), false);
  assert.match(src, /<ErrorState/);
  assert.match(src, /onRetry=\{chatError\.retryable && pending \? retryLast : undefined\}/);
  assert.match(src, /<Skeleton/);
  assert.match(src, /<MarkdownLite text=\{msg\.content\} \/>/);
  assert.match(src, /<AnswerSources mode=\{msg\.mode\} sources=\{msg\.sources\} \/>/, 'شارة المصادر تحت رد المدرّب');
  assert.match(src, /من ملفاتك/, 'وسم الإجابة المبنية على ملفات الطالب');
  assert.match(src, /إجابة عامة/, 'وسم الإجابة من المعرفة العامة');
  assert.match(src, /aria-busy=\{loading \|\| undefined\}/);
});
