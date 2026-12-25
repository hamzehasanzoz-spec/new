-- جدول نتائج الألعاب (MEDDY BUDDY)
-- شغّل هذا في Supabase SQL Editor

create table if not exists public.game_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null,
  score integer default 0,
  max_score integer default 0,
  xp integer default 0,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_game_results_user on public.game_results(user_id);
create index if not exists idx_game_results_mode on public.game_results(mode);

-- تفعيل RLS مع سياسة أن المستخدم يرى ويكتب نتائجه فقط
alter table public.game_results enable row level security;

drop policy if exists "game_results_select_own" on public.game_results;
create policy "game_results_select_own" on public.game_results
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "game_results_insert_own" on public.game_results;
create policy "game_results_insert_own" on public.game_results
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "game_results_delete_own" on public.game_results;
create policy "game_results_delete_own" on public.game_results
  for delete
  to authenticated
  using (auth.uid() = user_id);