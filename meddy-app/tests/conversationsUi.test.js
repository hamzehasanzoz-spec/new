import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');

test('محادثاتي منسّق رفيع: منطق في hook ومجموعة وحوار مستقلان', () => {
  const screen = read('src/components/MyConversations.jsx');
  assert.match(screen, /import useMyConversations from '\.\.\/features\/chat\/useMyConversations'/);
  assert.match(screen, /import ConversationGroup from '\.\.\/features\/chat\/ConversationGroup'/);
  assert.match(screen, /import RenameConversationDialog from '\.\.\/features\/chat\/RenameConversationDialog'/);
  assert.match(screen, /useMyConversations\(\{ session, onOpenConversation \}\)/);
  assert.match(screen, /<ConversationGroup/);
  assert.match(screen, /<RenameConversationDialog/);
  for (const fn of ['listConversationsWithCounts', 'deleteConversations', 'renameConversation', 'confirmDialog', 'useState']) {
    assert.equal(screen.includes(fn), false, `${fn} ليس في الشاشة`);
  }
  assert.equal(/<form\b/.test(screen), false, 'نموذج إعادة التسمية في الحوار المستقل');
});

test('useMyConversations يدير التحميل والبحث والتجميع والتحديد والحذف وإعادة التسمية', () => {
  const hook = read('src/features/chat/useMyConversations.js');
  for (const name of [
    'listConversationsWithCounts', 'deleteConversations', 'renameConversation',
    'confirmDialog', 'friendlyAction', 'toast',
  ]) {
    assert.ok(hook.includes(name), `المنطق يستخدم ${name}`);
  }
  assert.match(hook, /export default function useMyConversations\(\{ session, onOpenConversation \}\)/);
  assert.match(hook, /if \(userId\) loadData\(\)/);
  assert.match(hook, /const filtered = useMemo/);
  assert.match(hook, /const grouped = useMemo/);
  assert.match(hook, /groups\.today\.push\(c\)/);
  assert.match(hook, /groups\.yesterday\.push\(c\)/);
  assert.match(hook, /groups\.lastWeek\.push\(c\)/);
  assert.match(hook, /groups\.older\.push\(c\)/);
  assert.match(hook, /confirmDialog\(`حذف \$\{selectedIds\.length\} محادثة\؟ لا يمكن التراجع\.`\)/);
  assert.match(hook, /if \(!next\)/);
  assert.match(hook, /toast\.warning\('العنوان لا يمكن أن يكون فارغاً'\)/);
  assert.match(hook, /if \(selectionMode\) toggleSelect\(id\)/);
  assert.match(hook, /return \{/);
});

test('ConversationGroup يعرض h2 والصفوف القابلة للفتح وزرّي التعديل والحذف', () => {
  const group = read('src/features/chat/ConversationGroup.jsx');
  assert.match(group, /export default function ConversationGroup\(/);
  assert.match(group, /import \{ Panel, Badge \} from '\.\.\/\.\.\/components\/ui\/Page'/);
  assert.match(group, /if \(conversations\.length === 0\) return null/);
  assert.match(group, /<h2 className="mb-2 flex items-center gap-2 px-1/);
  assert.match(group, /<Badge tone="neutral">\{conversations\.length\}<\/Badge>/);
  assert.match(group, /aria-label=\{`تحديد المحادثة: \$\{conv\.title\}`\}/);
  assert.match(group, /aria-label="تعديل العنوان"/);
  assert.match(group, /aria-label="حذف"/);
  assert.match(group, /onClick=\{\(e\) => \{ e\.stopPropagation\(\); onRename\(conv\.id, conv\.title\); \}\}/);
  assert.match(group, /onClick=\{\(e\) => \{ e\.stopPropagation\(\); onDelete\(conv\.id\); \}\}/);
});

test('RenameConversationDialog يحفظ فخ التركيز ويتحقق من النموذج', () => {
  const dialog = read('src/features/chat/RenameConversationDialog.jsx');
  assert.match(dialog, /import useDialogA11y from '\.\.\/\.\.\/hooks\/useDialogA11y'/);
  assert.match(dialog, /useDialogA11y\(true, onClose\)/);
  assert.match(dialog, /role="dialog"/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /aria-labelledby="rename-dialog-title"/);
  assert.match(dialog, /<form onSubmit=\{onSubmit\}/);
  assert.match(dialog, /htmlFor="rename-conversation-input"/);
  assert.match(dialog, /id="rename-conversation-input"/);
  assert.match(dialog, /maxLength=\{80\}/);
});
