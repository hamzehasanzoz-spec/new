import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const sql = read('supabase-chat-files.sql');

test('مخطط المحادثات والملفات يفعّل pgvector بالبعد المطابق لـ Jina', () => {
  const ai = read('server/ai.js');
  assert.match(sql, /create extension if not exists vector with schema extensions/i);
  assert.match(ai, /dimensions:\s*1024/);
  assert.match(sql, /embedding extensions\.vector\(1024\) not null/);
  assert.match(sql, /using hnsw \(embedding extensions\.vector_cosine_ops\)/);
});

test('الجداول الأربعة موجودة مع الحذف المتسلسل وفهارس الاستعلام', () => {
  for (const table of ['conversations', 'messages', 'documents', 'document_chunks']) {
    assert.match(
      sql,
      new RegExp(`create table if not exists public\\.${table} \\(`, 'i'),
      `جدول ${table} مفقود`,
    );
    assert.match(
      sql,
      new RegExp(`alter table public\\.${table} enable row level security`, 'i'),
      `RLS غير مفعّلة على ${table}`,
    );
  }
  assert.match(sql, /conversation_id uuid not null references public\.conversations\(id\) on delete cascade/);
  assert.match(sql, /document_id uuid not null references public\.documents\(id\) on delete cascade/);
  assert.match(sql, /unique \(document_id, chunk_index\)/);
  assert.match(sql, /trg_conversations_updated/);
  assert.match(sql, /trg_documents_updated/);
});

test('سياسات RLS تقصر بيانات الطالب على صاحبها وتسمح للمشرف', () => {
  assert.match(sql, /conversations_own[\s\S]*?auth\.uid\(\) = user_id/);
  assert.match(sql, /messages_own[\s\S]*?c\.user_id = auth\.uid\(\)/);
  assert.match(sql, /documents_insert_own[\s\S]*?status = 'pending'/);
  assert.match(sql, /documents_select_own[\s\S]*?auth\.uid\(\) = user_id/);
  assert.match(sql, /documents_admin_all[\s\S]*?p\.role = 'admin'/);
  assert.match(sql, /document_chunks_insert_own[\s\S]*?d\.user_id = auth\.uid\(\)/);
});

test('دالة البحث الدلالي آمنة ومتوافقة مع عقد retrieveChunks', () => {
  assert.match(sql, /create or replace function public\.match_document_chunks/);
  assert.match(sql, /security invoker/);
  assert.equal(sql.includes('security definer'), false, 'لا تستخدم security definer');
  assert.match(sql, /set search_path = public, extensions/);
  for (const field of ['id uuid', 'document_id uuid', 'chunk_index int', 'content text', 'metadata jsonb', 'file_title text', 'filename text', 'similarity double precision']) {
    assert.ok(sql.includes(field), `الحقل ${field} مفقود من نتيجة الدالة`);
  }
  assert.match(sql, /where d\.user_id = auth\.uid\(\)/);
  assert.match(sql, /and d\.status <> 'rejected'/);
  assert.match(sql, /filter_user_id is null or d\.user_id = filter_user_id/);
  assert.match(sql, /limit greatest\(1, least\(coalesce\(match_count, 5\), 50\)\)/);
  assert.match(sql, /revoke all on function public\.match_document_chunks\(extensions\.vector, double precision, integer, uuid\) from anon/);
  assert.match(sql, /grant execute on function public\.match_document_chunks\(extensions\.vector, double precision, integer, uuid\) to authenticated/);
});
