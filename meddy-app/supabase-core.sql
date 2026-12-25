-- supabase-core.sql — الجداول الأساسية لـ MEDDY BUDDY
-- شغّل هذا الملف أولاً في Supabase → SQL Editor قبل باقي ملفات supabase-*.sql.
-- يتضمن: profiles (مع إنشاء تلقائي عند التسجيل وحماية role)، waitlist،
-- subjects، professors، professor_styles، student_grades، weekly_performance،
-- wrong_answers، user_activity — مع سياسات RLS صريحة لـ authenticated.

-- ═══════════════════════════════════════════════════════════════════
-- 1) تحديث updated_at (مع search_path ثابت)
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

-- ═══════════════════════════════════════════════════════════════════
-- 2) الملفات الشخصية (profiles)
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  role text not null default 'student' check (role in ('student', 'admin')),
  year int check (year between 1 and 6),
  university text not null default '',
  faculty_name text not null default '',
  faculty_slug text not null default '',
  current_stage text not null default '',
  score_goal text not null default '',
  target_subjects jsonb not null default '[]'::jsonb,
  subject_levels jsonb not null default '{}'::jsonb,
  daily_hours text not null default '',
  subject_level text not null default '',
  favorite_subjects text not null default '',
  study_time text not null default '',
  study_methods jsonb not null default '[]'::jsonb,
  study_env text not null default '',
  obstacles jsonb not null default '[]'::jsonb,
  explanation_style text not null default '',
  response_speed text not null default '',
  questionnaire_completed boolean not null default false,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ترقية آمنة إن كان الجدول موجوداً من نسخة أقدم.
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists email text not null default '';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists role text not null default 'student';
alter table public.profiles add column if not exists year int;
alter table public.profiles add column if not exists university text not null default '';
alter table public.profiles add column if not exists faculty_name text not null default '';
alter table public.profiles add column if not exists faculty_slug text not null default '';
alter table public.profiles add column if not exists current_stage text not null default '';
alter table public.profiles add column if not exists score_goal text not null default '';
alter table public.profiles add column if not exists target_subjects jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists subject_levels jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists daily_hours text not null default '';
alter table public.profiles add column if not exists subject_level text not null default '';
alter table public.profiles add column if not exists favorite_subjects text not null default '';
alter table public.profiles add column if not exists study_time text not null default '';
alter table public.profiles add column if not exists study_methods jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists study_env text not null default '';
alter table public.profiles add column if not exists obstacles jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists explanation_style text not null default '';
alter table public.profiles add column if not exists response_speed text not null default '';
alter table public.profiles add column if not exists questionnaire_completed boolean not null default false;
alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('student', 'admin'));
  end if;
end $$;

create index if not exists idx_profiles_created_at on public.profiles (created_at desc);
create index if not exists idx_profiles_faculty on public.profiles (faculty_slug);

-- هل المستخدم الحالي مشرف؟ SECURITY DEFINER لتفادي استدعاء RLS على profiles من داخل سياساتها.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, service_role;

-- إنشاء ملف شخصي تلقائياً عند تسجيل مستخدم جديد (role دائماً student).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(btrim(new.raw_user_meta_data->>'full_name'), ''), ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- منع المستخدم العادي من ترقية نفسه أو تغيير معرّف الحساب.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'لا يمكن تغيير معرّف الحساب.' using errcode = '42501';
  end if;
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'لا يمكنك تغيير صلاحيتك.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard on public.profiles;
create trigger trg_profiles_guard
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- مزامنة الملفات الشخصية للمستخدمين الموجودين سابقاً (بلا ترقية صلاحيات).
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(nullif(btrim(u.raw_user_meta_data->>'full_name'), ''), ''),
  'student'
from auth.users u
on conflict (id) do nothing;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id and role = 'student');

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists profiles_admin_select on public.profiles;
create policy profiles_admin_select on public.profiles
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ═══════════════════════════════════════════════════════════════════
-- 3) قائمة الانتظار (waitlist)
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  faculty_slug text not null,
  year int not null check (year between 1 and 6),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_waitlist_email_lower
  on public.waitlist (lower(email));
create index if not exists idx_waitlist_created_at
  on public.waitlist (created_at desc);

alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon;
grant insert on public.waitlist to anon, authenticated;

drop policy if exists waitlist_insert_public on public.waitlist;
create policy waitlist_insert_public on public.waitlist
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(full_name)) between 1 and 120
    and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and faculty_slug in ('medicine', 'dentistry', 'pharmacy')
    and year between 1 and 6
  );

drop policy if exists waitlist_admin_select on public.waitlist;
create policy waitlist_admin_select on public.waitlist
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists waitlist_admin_delete on public.waitlist;
create policy waitlist_admin_delete on public.waitlist
  for delete
  to authenticated
  using (public.is_admin());

-- ═══════════════════════════════════════════════════════════════════
-- 4) المواد والدكاترة وأنماطهم
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  year int not null check (year between 1 and 6),
  faculty_slug text not null default 'medicine',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_subjects_faculty_year_name
  on public.subjects (faculty_slug, year, name);

create table if not exists public.professors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  subject text not null check (char_length(btrim(subject)) between 1 and 160),
  faculty_slug text not null default 'medicine',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_professors_faculty
  on public.professors (faculty_slug);

create table if not exists public.professor_styles (
  id uuid primary key default gen_random_uuid(),
  professor_id uuid not null references public.professors(id) on delete cascade,
  explanation_style text not null default '',
  question_style text not null default '',
  focus_areas text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_professor_styles_professor
  on public.professor_styles (professor_id);

drop trigger if exists trg_subjects_updated on public.subjects;
create trigger trg_subjects_updated
  before update on public.subjects
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_professors_updated on public.professors;
create trigger trg_professors_updated
  before update on public.professors
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_professor_styles_updated on public.professor_styles;
create trigger trg_professor_styles_updated
  before update on public.professor_styles
  for each row execute function public.touch_updated_at();

alter table public.subjects enable row level security;
alter table public.professors enable row level security;
alter table public.professor_styles enable row level security;
revoke all on public.subjects from anon;
revoke all on public.professors from anon;
revoke all on public.professor_styles from anon;

drop policy if exists subjects_select_authenticated on public.subjects;
create policy subjects_select_authenticated on public.subjects
  for select
  to authenticated
  using (true);

drop policy if exists subjects_admin_all on public.subjects;
create policy subjects_admin_all on public.subjects
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists professors_select_authenticated on public.professors;
create policy professors_select_authenticated on public.professors
  for select
  to authenticated
  using (true);

drop policy if exists professors_admin_all on public.professors;
create policy professors_admin_all on public.professors
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists professor_styles_select_authenticated on public.professor_styles;
create policy professor_styles_select_authenticated on public.professor_styles
  for select
  to authenticated
  using (true);

drop policy if exists professor_styles_admin_all on public.professor_styles;
create policy professor_styles_admin_all on public.professor_styles
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ═══════════════════════════════════════════════════════════════════
-- 5) السجل الأكاديمي والتقارير الأسبوعية والأخطاء والنشاط
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.student_grades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_name text not null check (char_length(btrim(subject_name)) between 1 and 80),
  year int check (year between 1 and 6),
  theory_grade numeric(5, 2) not null check (theory_grade >= 0 and theory_grade <= 100),
  practical_grade numeric(5, 2) not null check (practical_grade >= 0 and practical_grade <= 100),
  created_at timestamptz not null default now()
);

create index if not exists idx_student_grades_user
  on public.student_grades (user_id, created_at desc);

create table if not exists public.weekly_performance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  hours_studied numeric(6, 2) not null default 0 check (hours_studied >= 0),
  questions_attempted int not null default 0 check (questions_attempted >= 0),
  questions_correct int not null default 0 check (questions_correct >= 0),
  subjects_studied jsonb not null default '[]'::jsonb,
  mood text not null default '',
  challenges text,
  achievements text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start),
  check (questions_correct <= questions_attempted)
);

create index if not exists idx_weekly_performance_user
  on public.weekly_performance (user_id, week_start desc);

drop trigger if exists trg_weekly_performance_updated on public.weekly_performance;
create trigger trg_weekly_performance_updated
  before update on public.weekly_performance
  for each row execute function public.touch_updated_at();

create table if not exists public.wrong_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text,
  topic text,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  correct_index int not null default 0,
  user_answer_index int,
  explanation text,
  created_at timestamptz not null default now()
);

create index if not exists idx_wrong_answers_user
  on public.wrong_answers (user_id, created_at desc);

create table if not exists public.user_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_date date not null default current_date,
  activities jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, activity_date)
);

create index if not exists idx_user_activity_user_date
  on public.user_activity (user_id, activity_date desc);

alter table public.student_grades enable row level security;
alter table public.weekly_performance enable row level security;
alter table public.wrong_answers enable row level security;
alter table public.user_activity enable row level security;
revoke all on public.student_grades from anon;
revoke all on public.weekly_performance from anon;
revoke all on public.wrong_answers from anon;
revoke all on public.user_activity from anon;

drop policy if exists student_grades_own on public.student_grades;
create policy student_grades_own on public.student_grades
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists weekly_performance_own on public.weekly_performance;
create policy weekly_performance_own on public.weekly_performance
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists wrong_answers_own on public.wrong_answers;
create policy wrong_answers_own on public.wrong_answers
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists user_activity_own on public.user_activity;
create policy user_activity_own on public.user_activity
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
