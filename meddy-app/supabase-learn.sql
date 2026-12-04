-- supabase-learn.sql — جداول التعلّم والتحفيز لـ MEDDY BUDDY
-- شغّل هذا الملف في Supabase → SQL Editor.

-- ═══ التقدّم لكل درس ═══
create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  score int default 100,
  xp int default 0,
  completed_at timestamptz default now(),
  unique (user_id, lesson_id)
);
create index if not exists idx_user_progress_user on public.user_progress(user_id);

-- ═══ محاولات الدروس (للتتبع والتحليل) ═══
create table if not exists public.lesson_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  correct boolean default true,
  chosen int,
  created_at timestamptz default now()
);
create index if not exists idx_lesson_attempts_user on public.lesson_attempts(user_id);

-- ═══ القلوب ═══
create table if not exists public.hearts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  count int default 5,
  updated_at timestamptz default now()
);

-- ═══ الجواهر (العملة) ═══
create table if not exists public.user_currency (
  user_id uuid primary key references auth.users(id) on delete cascade,
  gems int default 0,
  updated_at timestamptz default now()
);

-- ═══ الدوريات ═══
create table if not exists public.leagues (
  id text primary key,
  name text not null,
  min_xp int not null
);
insert into public.leagues (id, name, min_xp) values
  ('bronze','برونزي',0),
  ('silver','فضي',500),
  ('gold','ذهبي',1500),
  ('emerald','زمردي',3000),
  ('diamond','ماسي',6000)
on conflict (id) do nothing;

create table if not exists public.league_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  league_id text references public.leagues(id),
  weekly_xp int default 0,
  week_start date
);

-- ═══ المهام اليومية ═══
create table if not exists public.daily_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id text not null,
  progress int default 0,
  claimed boolean default false,
  date date default current_date,
  unique (user_id, quest_id, date)
);

-- ═══ Streak ═══
create table if not exists public.user_streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current int default 0,
  longest int default 0,
  last_active date
);

-- ═══ RLS: كل مستخدم يرى بياناته فقط ═══
do $$
declare t text;
begin
  foreach t in array array['user_progress','lesson_attempts','hearts','user_currency','league_members','daily_quests','user_streaks']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists own_%I on public.%I;', t, t);
    execute format('create policy own_%I on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t, t);
  end loop;
end $$;

-- الدوريات: قراءة عامة
alter table public.leagues enable row level security;
drop policy if exists read_leagues on public.leagues;
create policy read_leagues on public.leagues for select using (true);