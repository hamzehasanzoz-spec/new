import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import {
  buildReportRow, clipReportText,
  MAX_REPORT_ANSWER, MAX_REPORT_NOTE, MAX_REPORT_QUESTION,
} from '../src/lib/reportModel.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('نموذج البلاغ يقصّ النصوص ويطبّع المسافات ويطلب المستخدم والإجابة', () => {
  assert.equal(clipReportText('  سطر\n\nثانٍ  ', 50), 'سطر ثانٍ');
  assert.equal(clipReportText(null, 50), '');
  assert.equal(clipReportText('أ'.repeat(10), 5), 'أأأأ…');
  assert.equal(clipReportText('أ'.repeat(10), 5).length, 5);

  assert.throws(() => buildReportRow({ userId: '', answer: 'إجابة' }), /سجّل الدخول/);
  assert.throws(() => buildReportRow({ userId: 'u1', answer: '   ' }), /لا توجد إجابة/);

  const row = buildReportRow({
    userId: ' 00000000-0000-0000-0000-000000000001 ',
    conversationId: 'conv-1',
    question: 'ما سبب ألم الصدر؟',
    answer: `${'إ'.repeat(MAX_REPORT_ANSWER + 20)}`,
    note: `${'م'.repeat(MAX_REPORT_NOTE + 5)}`,
  });
  assert.equal(row.user_id, '00000000-0000-0000-0000-000000000001');
  assert.equal(row.conversation_id, 'conv-1');
  assert.equal(row.question_excerpt, 'ما سبب ألم الصدر؟');
  assert.equal(row.answer_excerpt.length, MAX_REPORT_ANSWER);
  assert.ok(row.answer_excerpt.endsWith('…'));
  assert.equal(row.note.length, MAX_REPORT_NOTE);
  assert.equal(row.question_excerpt.length <= MAX_REPORT_QUESTION, true);
  assert.equal(buildReportRow({ userId: 'u1', answer: 'جواب' }).conversation_id, null);
});

test('جدول البلاغات محمي بـ RLS: المستخدم ينشئ بلاغاته فقط والمشرف يراجع', () => {
  const sql = read('supabase-answer-reports.sql');
  assert.match(sql, /create table if not exists public\.answer_reports/);
  assert.match(sql, /conversation_id uuid references public\.conversations\(id\) on delete set null/);
  assert.match(sql, /char_length\(question_excerpt\) <= 500/);
  assert.match(sql, /char_length\(answer_excerpt\) <= 1000/);
  assert.match(sql, /char_length\(note\) <= 500/);
  assert.match(sql, /alter table public\.answer_reports enable row level security/);
  assert.match(sql, /create policy answer_reports_insert_own[\s\S]*?auth\.uid\(\) = user_id/);
  assert.match(sql, /c\.id = conversation_id and c\.user_id = auth\.uid\(\)/, 'لا يمكن ربط بلاغ بمحادثة مستخدم آخر');
  assert.match(sql, /create policy answer_reports_select_own[\s\S]*?auth\.uid\(\) = user_id/);
  assert.match(sql, /create policy answer_reports_admin_all[\s\S]*?p\.role = 'admin'/);
  assert.equal(/using\s*\(\s*true\s*\)|with check\s*\(\s*true\s*\)/i.test(sql), false, 'لا سياسة مفتوحة');
});

test('تخزين البلاغ يمرّ عبر جلسة المستخدم وRLS بلا خدمة سرية', () => {
  const storage = read('src/lib/chatStorage.js');
  assert.match(storage, /import \{ buildReportRow \} from '\.\/reportModel'/);
  assert.match(storage, /export async function saveAnswerReport\(input\)/);
  assert.match(storage, /\.from\('answer_reports'\)\s*\n?\s*\.insert\(row\)/);
  assert.equal(/service_role|SERVICE_ROLE/.test(storage), false);
});

test('hook الدردشة يدير فتح البلاغ وإرساله ويستثني رسائل الترحيب', () => {
  const hook = read('src/features/chat/useChatCoach.js');
  assert.match(hook, /saveMessage, saveAnswerReport \} from '\.\.\/\.\.\/lib\/chatStorage'/);
  assert.match(hook, /role: 'assistant', content: GREETING, greeting: true/);
  assert.match(hook, /role: 'assistant', content: NEW_CHAT_GREETING, greeting: true/);
  assert.match(hook, /const openReport = \(index\) => \{/);
  assert.match(hook, /message\.role !== 'assistant' \|\| message\.greeting/, 'لا بلاغ على الترحيب');
  assert.match(hook, /const submitReport = async \(note\) => \{/);
  assert.match(hook, /await saveAnswerReport\(\{/);
  assert.match(hook, /setReportedIndexes\(\(prev\) =>/);
  assert.match(hook, /addToast\?\.\('success', 'شكراً لك\. أُرسل البلاغ لمراجعة المحتوى\.'\)/);
  assert.match(hook, /friendlyAction\('إرسال البلاغ', err\)/);
  assert.match(hook, /reportDraft,/);
  assert.match(hook, /openReport,/);
  assert.match(hook, /submitReport,/);
  assert.equal(hook.includes('err.message'), false, 'لا تفاصيل تقنية للطالب');
});

test('واجهة الرسائل تعرض زر الإبلاغ وحواره بوصولية كاملة', () => {
  const messages = read('src/features/chat/ChatMessages.jsx');
  assert.match(messages, /الإبلاغ عن خطأ/);
  assert.match(messages, /تم إرسال البلاغ/);
  assert.match(messages, /const canReport = !isUser && !isEmpty && !!msg\.content && !msg\.greeting/);
  assert.match(messages, /aria-disabled=\{isReported \|\| undefined\}/);
  assert.match(messages, /aria-haspopup=\{isReported \? undefined : 'dialog'\}/);
  assert.match(messages, /focus-visible:ring-2 focus-visible:ring-brand\/60/);
  assert.match(messages, /<ReportAnswerDialog/);
  assert.match(messages, /onSubmit=\{onSubmitReport\}/);

  const dialog = read('src/features/chat/ReportAnswerDialog.jsx');
  assert.match(dialog, /import useDialogA11y from '\.\.\/\.\.\/hooks\/useDialogA11y'/);
  assert.match(dialog, /useDialogA11y\(true, requestClose\)/);
  assert.match(dialog, /role="dialog"/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /aria-labelledby="report-answer-title"/);
  assert.match(dialog, /aria-describedby="report-answer-desc"/);
  assert.match(dialog, /htmlFor="report-answer-note"/);
  assert.match(dialog, /id="report-answer-note"/);
  assert.match(dialog, /maxLength=\{MAX_REPORT_NOTE\}/);
  assert.match(dialog, /role="alert"/);
  assert.match(dialog, /loading=\{submitting\}/);
  assert.match(dialog, /if \(!submitting\) onClose\(\)/, 'لا إغلاق أثناء الإرسال');

  const screen = read('src/components/ChatCoach.jsx');
  assert.match(screen, /onReport=\{chat\.openReport\}/);
  assert.match(screen, /reportDraft=\{chat\.reportDraft\}/);
  assert.match(screen, /onSubmitReport=\{chat\.submitReport\}/);
});
