-- supabase-chat-files.sql — محادثات المدرّب وملفات الطالب وفهرستها الدلالية (RAG) لـ MEDDY BUDDY
-- شغّل هذا الملف في Supabase → SQL Editor بعد supabase-core.sql و supabase-phase-e.sql (يعتمد على public.profiles).
-- يتطلب امتداد pgvector؛ السطر التالي يفعّله في مخطط extensions حيث تضعه Supabase.

create extension if not exists vector with schema extensions;

-- ═══════════════════════════════════════════════════════════════════
-- 1) المحادثات والرسائل (تستخدمها chatStorage.js في العميل)
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'محادثة جديدة',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_user_updated
  on public.conversations (user_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at);

-- ═══════════════════════════════════════════════════════════════════
-- 2) ملفات الطالب ومقتطفاتها المهيكلة (1024 بُعداً = jina-embeddings-v3)
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  filename text not null,
  mime_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  chunk_count int not null default 0 check (chunk_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_documents_user_created
  on public.documents (user_id, created_at desc);
create index if not exists idx_documents_status
  on public.documents (status);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index int not null check (chunk_index >= 0),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding extensions.vector(1024) not null,
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create index if not exists idx_document_chunks_document
  on public.document_chunks (document_id, chunk_index);
create index if not exists idx_document_chunks_embedding
  on public.document_chunks using hnsw (embedding extensions.vector_cosine_ops);

-- ═══════════════════════════════════════════════════════════════════
-- 3) تحديث updated_at تلقائياً
-- ═══════════════════════════════════════════════════════════════════
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_conversations_updated on public.conversations;
create trigger trg_conversations_updated before update on public.conversations
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_documents_updated on public.documents;
create trigger trg_documents_updated before update on public.documents
  for each row execute function public.touch_updated_at();

-- ═══════════════════════════════════════════════════════════════════
-- 4) RLS — كل طالب يرى بياناته فقط، والمشرف يرى الكل
-- ═══════════════════════════════════════════════════════════════════
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

drop policy if exists conversations_own on public.conversations;
create policy conversations_own on public.conversations
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists messages_own on public.messages;
create policy messages_own on public.messages
  for all
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists documents_admin_all on public.documents;
create policy documents_admin_all on public.documents
  for all
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists documents_select_own on public.documents;
create policy documents_select_own on public.documents
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists documents_insert_own on public.documents;
create policy documents_insert_own on public.documents
  for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists documents_delete_own on public.documents;
create policy documents_delete_own on public.documents
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists document_chunks_admin_all on public.document_chunks;
create policy document_chunks_admin_all on public.document_chunks
  for all
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists document_chunks_select_own on public.document_chunks;
create policy document_chunks_select_own on public.document_chunks
  for select
  to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id and d.user_id = auth.uid()
    )
  );

drop policy if exists document_chunks_insert_own on public.document_chunks;
create policy document_chunks_insert_own on public.document_chunks
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.documents d
      where d.id = document_id and d.user_id = auth.uid()
    )
  );

drop policy if exists document_chunks_delete_own on public.document_chunks;
create policy document_chunks_delete_own on public.document_chunks
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id and d.user_id = auth.uid()
    )
  );

-- ═══════════════════════════════════════════════════════════════════
-- 5) البحث الدلالي المستخدم في server/ai.js (retrieveChunks)
--    security invoker مقصود: RLS تُطبَّق على المستخدم المُصادَق،
--    وشرط d.user_id = auth.uid() يمنع أي قراءة خارج ملفات صاحب الجلسة.
-- ═══════════════════════════════════════════════════════════════════
create or replace function public.match_document_chunks(
  query_embedding extensions.vector(1024),
  match_threshold double precision default 0,
  match_count int default 5,
  filter_user_id uuid default null
)
returns table (
  id uuid,
  document_id uuid,
  chunk_index int,
  content text,
  metadata jsonb,
  file_title text,
  filename text,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    dc.id,
    dc.document_id,
    dc.chunk_index,
    dc.content,
    dc.metadata,
    d.title as file_title,
    d.filename,
    (1 - (dc.embedding <=> query_embedding))::double precision as similarity
  from public.document_chunks dc
  join public.documents d on d.id = dc.document_id
  where d.user_id = auth.uid()
    and d.status <> 'rejected'
    and (filter_user_id is null or d.user_id = filter_user_id)
    and (1 - (dc.embedding <=> query_embedding)) >= coalesce(match_threshold, 0)
  order by dc.embedding <=> query_embedding
  limit greatest(1, least(coalesce(match_count, 5), 50));
$$;

revoke all on function public.match_document_chunks(extensions.vector, double precision, integer, uuid) from public;
revoke all on function public.match_document_chunks(extensions.vector, double precision, integer, uuid) from anon;
grant execute on function public.match_document_chunks(extensions.vector, double precision, integer, uuid) to authenticated;
