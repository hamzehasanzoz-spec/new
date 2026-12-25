-- supabase-answer-reports.sql — بلاغات الطلاب عن إجابات المدرّب لـ MEDDY BUDDY
-- شغّل هذا الملف في Supabase → SQL Editor بعد supabase-core.sql و supabase-chat-files.sql
-- (يعتمد على public.conversations و public.profiles).

create table if not exists public.answer_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  question_excerpt text not null default '' check (char_length(question_excerpt) <= 500),
  answer_excerpt text not null default '' check (char_length(answer_excerpt) <= 1000),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_answer_reports_created
  on public.answer_reports (created_at desc);
create index if not exists idx_answer_reports_user
  on public.answer_reports (user_id, created_at desc);

alter table public.answer_reports enable row level security;

drop policy if exists answer_reports_insert_own on public.answer_reports;
create policy answer_reports_insert_own on public.answer_reports
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      conversation_id is null
      or exists (
        select 1 from public.conversations c
        where c.id = conversation_id and c.user_id = auth.uid()
      )
    )
  );

drop policy if exists answer_reports_select_own on public.answer_reports;
create policy answer_reports_select_own on public.answer_reports
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists answer_reports_admin_all on public.answer_reports;
create policy answer_reports_admin_all on public.answer_reports
  for all
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
