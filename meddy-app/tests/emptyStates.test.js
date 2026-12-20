import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');

test('EmptyState يحترم imageSize الذي كان يُمرَّر ويُتجاهَل', () => {
  const source = read('src/components/ui/EmptyState.jsx');
  assert.match(source, /imageSize = 80/);
  assert.match(source, /style=\{\{ width: boxSize, height: boxSize \}\}/);
  assert.match(source, /Math\.max\(16, Math\.round\(boxSize \* 0\.45\)\)/);
  assert.doesNotMatch(source, /w-20 h-20/, 'لا حجم مثبّت يتجاهل الخاصية');
});

test('variant=compact يرسم بطاقة صغيرة بدل كتلة كبيرة', () => {
  const source = read('src/components/ui/EmptyState.jsx');
  assert.match(source, /compact \? Math\.min\(imageSize, 56\)/);
  assert.match(source, /rounded-2xl border border-border bg-surface-card p-8/);
  assert.match(source, /'mt-3 text-base font-bold text-content'/);
});

test('الشاشات الفارغة تستخدم EmptyState موحّداً بدل نسخ يدوية', () => {
  const screens = [
    'src/features/learn/UnitPath.jsx',
    'src/features/learn/StageSessions.jsx',
    'src/features/learn/MistakesBank.jsx',
    'src/features/challenge/SubjectChallenges.jsx',
    'src/features/chat/ChatSidebar.jsx',
    'src/components/MyConversations.jsx',
    'src/features/admin/FilesLibrary.jsx',
  ];
  for (const file of screens) {
    const source = read(file);
    assert.match(source, /import EmptyState from '.*EmptyState'/, `${file} يستورد EmptyState`);
    assert.match(source, /variant="compact"/, `${file} يستخدم النسخة المصغّرة`);
    assert.doesNotMatch(source, /text-center py-10/, `${file} بلا نسخة يدوية`);
  }
  assert.equal(/<Panel className="p-12 text-center">/.test(read('src/features/admin/FilesLibrary.jsx')), false,
    'مكتبة الملفات لم تعد ترسم حالتها الفارغة بنفسها');
});

test('بانتظار المحتوى ليس حالة فارغة: StageSessions يفصل التحميل عن الفراغ', () => {
  const stage = read('src/features/learn/StageSessions.jsx');
  assert.match(stage, /import LoadingState from '.*LoadingState'/);
  assert.match(stage, /content\.status === 'loading' \?[\s\S]{0,160}<LoadingState/);
  assert.match(stage, /hint="لحظات فقط/);
});

test('SkeletonList يُعلن التحميل ويترك الأشكال للبصر', () => {
  const source = read('src/components/ui/Skeleton.jsx');
  const block = source.slice(source.indexOf('export function SkeletonList'));
  assert.match(block, /role="status"/);
  assert.match(block, /aria-live="polite"/);
  assert.match(block, /className="sr-only">\{label\}/);
  assert.match(block, /aria-hidden="true"/);
});
