-- supabase-push.sql — اشتراكات إشعارات الويب (تذكير مسائي).
-- شغّل هذا الملف كاملاً في Supabase → SQL Editor.
-- الجدول يستقبل اشتراكاً واحداً لكل جهاز/متصفح (endpoint فريد).

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  reminder_hour int not null default 20 check (reminder_hour between 0 and 23),
  timezone text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists push_select_own on public.push_subscriptions;
create policy push_select_own on public.push_subscriptions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists push_insert_own on public.push_subscriptions;
create policy push_insert_own on public.push_subscriptions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists push_update_own on public.push_subscriptions;
create policy push_update_own on public.push_subscriptions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists push_delete_own on public.push_subscriptions;
create policy push_delete_own on public.push_subscriptions
  for delete
  to authenticated
  using (auth.uid() = user_id);
