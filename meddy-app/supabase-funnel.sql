-- supabase-funnel.sql — قراءة إدارية لجدول analytics_events لعرض قمع المنتج.
-- شغّل هذا الملف في Supabase → SQL Editor بعد supabase-core.sql و supabase-analytics.sql
-- (يعتمد على public.profiles وعلى تفعيل RLS في analytics_events).
--
-- الكتابة تبقى من /api/analytics بمفتاح service role فقط؛ هذه السياسة تسمح
-- للمدير الموثّق بالقراءة فقط، ولا تفتح أي وصول للمستخدم العادي أو المجهول.

alter table public.analytics_events enable row level security;

drop policy if exists analytics_events_admin_select on public.analytics_events;
create policy analytics_events_admin_select on public.analytics_events
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
