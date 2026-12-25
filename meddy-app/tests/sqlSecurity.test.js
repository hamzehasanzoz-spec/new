import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));
const sqlFiles = readdirSync(root).filter((name) => /^supabase-.*\.sql$/.test(name));
const allSql = sqlFiles.map((name) => read(name)).join('\n');
const core = read('supabase-core.sql');

test('supabase-core.sql ينشئ الجداول الأساسية الناقصة بكل الأعمدة التي يستخدمها التطبيق', () => {
  for (const table of [
    'profiles', 'waitlist', 'subjects', 'professors', 'professor_styles',
    'student_grades', 'weekly_performance', 'wrong_answers', 'user_activity',
  ]) {
    assert.match(
      core,
      new RegExp(`create table if not exists public\\.${table} \\(`, 'i'),
      `جدول ${table} مفقود من supabase-core.sql`,
    );
  }
  assert.match(core, /id uuid primary key references auth\.users\(id\) on delete cascade/);
  for (const column of [
    'full_name', 'email', 'avatar_url', 'role', 'year', 'university', 'faculty_name',
    'faculty_slug', 'current_stage', 'score_goal', 'target_subjects', 'subject_levels',
    'daily_hours', 'subject_level', 'favorite_subjects', 'study_time', 'study_methods',
    'study_env', 'obstacles', 'explanation_style', 'response_speed',
    'questionnaire_completed', 'status', 'created_at', 'updated_at',
  ]) {
    assert.match(core, new RegExp(`\\b${column}\\b`), `عمود profiles.${column} مفقود`);
  }
  assert.match(core, /create unique index if not exists idx_waitlist_email_lower\s+on public\.waitlist \(lower\(email\)\)/);
  assert.match(core, /unique \(user_id, week_start\)/);
  assert.match(core, /unique \(user_id, activity_date\)/);
  assert.match(core, /professor_id uuid not null references public\.professors\(id\) on delete cascade/);
});

test('ملف profiles محمي من ترقية الصلاحية ذاتياً ويُنشأ تلقائياً عند التسجيل', () => {
  assert.match(core, /alter table public\.profiles enable row level security/);
  assert.match(core, /create or replace function public\.is_admin\(\)[\s\S]*?security definer[\s\S]*?set search_path = public/);
  assert.match(core, /create or replace function public\.handle_new_user\(\)[\s\S]*?security definer[\s\S]*?set search_path = public/);
  assert.match(core, /new\.raw_user_meta_data->>'full_name'/);
  assert.match(core, /drop trigger if exists on_auth_user_created on auth\.users/);
  assert.match(core, /create trigger on_auth_user_created\s+after insert on auth\.users/);
  assert.match(core, /create or replace function public\.protect_profile_privileges\(\)/);
  assert.match(core, /if new\.id is distinct from old\.id/);
  assert.match(core, /if new\.role is distinct from old\.role/);
  assert.match(core, /and auth\.uid\(\) is not null\s+and not public\.is_admin\(\)/);
  assert.match(core, /raise exception .* using errcode = '42501'/);
  assert.match(core, /create trigger trg_profiles_guard\s+before update on public\.profiles/);
  assert.match(core, /create policy profiles_select_own on public\.profiles[\s\S]*?to authenticated[\s\S]*?auth\.uid\(\) = id/);
  assert.match(core, /create policy profiles_insert_own on public\.profiles[\s\S]*?to authenticated[\s\S]*?role = 'student'/);
  assert.match(core, /create policy profiles_update_own on public\.profiles[\s\S]*?to authenticated/);
  assert.match(core, /create policy profiles_admin_select on public\.profiles[\s\S]*?to authenticated[\s\S]*?public\.is_admin\(\)/);
  assert.match(core, /create policy profiles_admin_update on public\.profiles[\s\S]*?to authenticated[\s\S]*?public\.is_admin\(\)/);
  assert.equal(/on public\.profiles\s+for delete/i.test(core), false, 'الحذف الكامل يمرّ عبر دالة الخادم بمفتاح الخدمة');
});

test('قائمة الانتظار: إدراج عام محكوم والقراءة والحذف للمشرف فقط', () => {
  const waitlist = core.slice(core.indexOf('create table if not exists public.waitlist'));
  assert.match(waitlist, /alter table public\.waitlist enable row level security/);
  assert.match(waitlist, /create policy waitlist_insert_public on public\.waitlist\s+for insert\s+to anon, authenticated\s+with check \(/);
  assert.match(waitlist, /waitlist_insert_public[\s\S]*?faculty_slug in \('medicine', 'dentistry', 'pharmacy'\)/);
  assert.match(waitlist, /create policy waitlist_admin_select on public\.waitlist\s+for select\s+to authenticated\s+using \(public\.is_admin\(\)\)/);
  assert.match(waitlist, /create policy waitlist_admin_delete on public\.waitlist\s+for delete\s+to authenticated\s+using \(public\.is_admin\(\)\)/);
  assert.equal(/on public\.waitlist\s+for update/i.test(waitlist), false);
  assert.equal(/with check \(true\)/i.test(waitlist), false, 'لا إدراج مفتوح بلا تحقق');
});

test('المواد والدكاترة: قراءة للمصادقين وكتابة للمشرف، والسجلات الشخصية لصاحبها فقط', () => {
  for (const table of ['subjects', 'professors', 'professor_styles']) {
    assert.match(core, new RegExp(`create policy ${table}_select_authenticated on public\\.${table}\\s+for select\\s+to authenticated`));
    assert.match(core, new RegExp(`create policy ${table}_admin_all on public\\.${table}[\\s\\S]*?to authenticated[\\s\\S]*?public\\.is_admin\\(\\)`));
    assert.match(core, new RegExp(`alter table public\\.${table} enable row level security`));
  }
  for (const table of ['student_grades', 'weekly_performance', 'wrong_answers', 'user_activity']) {
    assert.match(core, new RegExp(`alter table public\\.${table} enable row level security`));
    assert.match(
      core,
      new RegExp(`create policy ${table}_own on public\\.${table}\\s+for all\\s+to authenticated\\s+using \\(auth\\.uid\\(\\) = user_id\\)\\s+with check \\(auth\\.uid\\(\\) = user_id\\)`),
    );
  }
});

test('كل جدول في ملفات SQL مفعّل عليه RLS وكل سياسة مقيّدة بدور صريح', () => {
  const tables = new Set();
  const tableRe = /create table if not exists public\.([a-z_]+)/gi;
  let tableMatch;
  while ((tableMatch = tableRe.exec(allSql))) tables.add(tableMatch[1]);
  assert.ok(tables.size >= 18, `عدد الجداول المكتشفة ${tables.size}`);
  for (const table of tables) {
    assert.match(
      allSql,
      new RegExp(`alter table public\\.${table}\\s+enable row level security`, 'i'),
      `RLS غير مفعّلة على ${table}`,
    );
  }

  const policyRe = /create policy[\s\S]*?;/gi;
  let policyMatch;
  let policyCount = 0;
  while ((policyMatch = policyRe.exec(allSql))) {
    policyCount += 1;
    assert.match(
      policyMatch[0],
      /\bto\s+(authenticated|anon|public|service_role)/i,
      `سياسة بلا دور صريح: ${policyMatch[0].slice(0, 80).replace(/\s+/g, ' ')}`,
    );
  }
  assert.ok(policyCount >= 40, `عدد السياسات المكتشفة ${policyCount}`);
});

test('الدوال في ملفات SQL تثبّت search_path وview التغطية يحترم RLS', () => {
  assert.match(read('supabase-phase-e.sql'), /create or replace view public\.coverage_view\s+with \(security_invoker = true\) as/);
  assert.equal(read('supabase-chat-files.sql').includes('security definer'), false, 'chat-files لا يستخدم security definer');
  for (const name of sqlFiles) {
    const sql = read(name);
    const fnRe = /create or replace function[\s\S]*?\$\$;/gi;
    let fnMatch;
    while ((fnMatch = fnRe.exec(sql))) {
      assert.match(
        fnMatch[0],
        /set search_path\s*=/i,
        `دالة بلا search_path ثابت في ${name}: ${fnMatch[0].slice(0, 60).replace(/\s+/g, ' ')}`,
      );
    }
  }
});

test('استبيان الإعداد يكمل الملف الشخصي ويحوّل الإدارة السنة الفارغة إلى null', () => {
  const questionnaire = read('src/components/Questionnaire.jsx');
  assert.match(questionnaire, /\.update\(\{ \.\.\.answers, questionnaire_completed: true \}\)/);
  const admin = read('src/features/admin/useAdminData.js');
  assert.match(admin, /const parsedYear = parseInt\(data\.year, 10\)/);
  assert.match(admin, /year: Number\.isInteger\(parsedYear\) \? parsedYear : null/);
  const waitlist = read('src/components/Waitlist.jsx');
  assert.match(waitlist, /year: Number\(form\.year\)/);
  assert.match(waitlist, /email: form\.email\.trim\(\)\.toLowerCase\(\)/);
});
