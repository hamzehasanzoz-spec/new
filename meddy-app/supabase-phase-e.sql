-- supabase-phase-e.sql — المرحلة E: الأسئلة + الملفات + تغطية المنهاج
-- شغّل هذا الملف في Supabase → SQL Editor بعد supabase-core.sql و supabase-learn.sql.

-- ═══════════════════════════════════════════════════════════════════
-- 1) جدول الأسئلة (مسودة → مراجعة → نشر)
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.questions (
  id text primary key,
  subject_id text not null,
  topic_id text,
  type text not null default 'mcq',
  stem text not null,
  options jsonb not null default '[]'::jsonb,
  correct int not null default 0,
  explanation text,
  difficulty text not null default 'medium',
  status text not null default 'draft'
    check (status in ('draft', 'review', 'published', 'rejected')),
  source_id text,
  created_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_questions_subject on public.questions(subject_id);
create index if not exists idx_questions_status on public.questions(status);
create index if not exists idx_questions_type on public.questions(type);

-- ═══════════════════════════════════════════════════════════════════
-- 2) جدول الملفات (مرتبطة بمادة)
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.files (
  id text primary key,
  subject_id text not null,
  title text not null,
  kind text not null default 'link'
    check (kind in ('pdf', 'image', 'link', 'doc')),
  url text,
  size bigint not null default 0,
  license text,
  offline boolean not null default false,
  status text not null default 'published'
    check (status in ('draft', 'review', 'published', 'rejected')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_files_subject on public.files(subject_id);
create index if not exists idx_files_status on public.files(status);

-- ═══════════════════════════════════════════════════════════════════
-- 3) عرض التغطية (يتحدث تلقائياً من جدول الأسئلة)
-- ═══════════════════════════════════════════════════════════════════
create or replace view public.coverage_view
with (security_invoker = true) as
select
  subject_id,
  count(*) as authored,
  count(*) filter (where status = 'review') as in_review,
  count(*) filter (where status = 'published') as published,
  count(*) filter (where status = 'draft') as drafts,
  round(
    least(100, (count(*) filter (where status = 'published'))::numeric / 64 * 100),
    1
  ) as coverage_pct,
  count(*) filter (where source_id is not null and source_id <> '') as sourced,
  round(
    least(100, (count(*) filter (where source_id is not null and source_id <> ''))::numeric
      / greatest(count(*), 1) * 100),
    1
  ) as source_pct
from public.questions
group by subject_id;

-- ═══════════════════════════════════════════════════════════════════
-- 4) RLS
-- ═══════════════════════════════════════════════════════════════════
alter table public.questions enable row level security;
alter table public.files enable row level security;

-- قراءة الأسئلة المنشورة لكل المستخدمين المسجلين
drop policy if exists questions_read_published on public.questions;
create policy questions_read_published on public.questions
  for select
  to authenticated
  using (status = 'published');

-- قراءة كل الأسئلة للمشرف
drop policy if exists questions_admin_all on public.questions;
create policy questions_admin_all on public.questions
  for all
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- الملفات: المنشور للجميع، والكل للمشرف
drop policy if exists files_read_published on public.files;
create policy files_read_published on public.files
  for select
  to authenticated
  using (status = 'published');

drop policy if exists files_admin_all on public.files;
create policy files_admin_all on public.files
  for all
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- ═══════════════════════════════════════════════════════════════════
-- 5) تحديث updated_at تلقائياً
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

drop trigger if exists trg_questions_updated on public.questions;
create trigger trg_questions_updated before update on public.questions
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_files_updated on public.files;
create trigger trg_files_updated before update on public.files
  for each row execute function public.touch_updated_at();
