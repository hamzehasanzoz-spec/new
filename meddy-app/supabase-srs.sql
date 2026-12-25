-- supabase-srs.sql — تخزين بطاقات المراجعة المتباعدة لكل مستخدم.
-- شغّل هذا الملف كاملاً في Supabase → SQL Editor.
-- المصدر الأساسي للتطبيق يبقى localStorage؛ هذا الجدول مرآة للسحابة.

create table if not exists public.srs_cards (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  subject_id text,
  step int not null default 0 check (step between 0 and 6),
  due_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create index if not exists idx_srs_cards_due on public.srs_cards(user_id, due_at);

alter table public.srs_cards enable row level security;

drop policy if exists srs_select_own on public.srs_cards;
create policy srs_select_own on public.srs_cards
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists srs_insert_own on public.srs_cards;
create policy srs_insert_own on public.srs_cards
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists srs_update_own on public.srs_cards;
create policy srs_update_own on public.srs_cards
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists srs_delete_own on public.srs_cards;
create policy srs_delete_own on public.srs_cards
  for delete
  to authenticated
  using (auth.uid() = user_id);
