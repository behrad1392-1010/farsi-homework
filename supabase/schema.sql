-- ============================================================
-- سامانه تکالیف کلاس فارسی — اسکیمای Supabase
-- این کد را یک‌جا در SQL Editor پروژه Supabase خود اجرا کنید
-- (Dashboard → SQL Editor → New query → Paste → Run)
-- ============================================================

-- جدول تکالیف
create table if not exists assignments (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text not null default '',
  due_date    date,
  published   boolean not null default true,
  media       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

-- جدول ارسال‌های بچه‌ها
create table if not exists submissions (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_name  text not null,
  student_class text,
  files         jsonb not null default '[]'::jsonb,
  status        text not null default 'new' check (status in ('new', 'checked')),
  created_at    timestamptz not null default now()
);

create index if not exists idx_submissions_assignment
  on submissions (assignment_id);

-- ── RLS: دسترسی باز برای سایت کلاسی (با کلید anon) ──
alter table assignments enable row level security;
alter table submissions enable row level security;

drop policy if exists "public all assignments" on assignments;
create policy "public all assignments" on assignments
  for all using (true) with check (true);

drop policy if exists "public all submissions" on submissions;
create policy "public all submissions" on submissions
  for all using (true) with check (true);

-- دسترسی مستقیم به نقش anon (کلید publishable سایت)
grant select, insert, update, delete on assignments to anon;
grant select, insert, update, delete on submissions to anon;
grant usage on schema public to anon;

-- ── باکت‌های ذخیره‌سازی فایل ──
insert into storage.buckets (id, name, public)
values ('assignment-media', 'assignment-media', true),
       ('submissions', 'submissions', true)
on conflict (id) do nothing;

drop policy if exists "public read homework files" on storage.objects;
create policy "public read homework files" on storage.objects
  for select using (bucket_id in ('assignment-media', 'submissions'));

drop policy if exists "public upload homework files" on storage.objects;
create policy "public upload homework files" on storage.objects
  for insert with check (bucket_id in ('assignment-media', 'submissions'));

drop policy if exists "public update homework files" on storage.objects;
create policy "public update homework files" on storage.objects
  for update using (bucket_id in ('assignment-media', 'submissions'));

drop policy if exists "public delete homework files" on storage.objects;
create policy "public delete homework files" on storage.objects
  for delete using (bucket_id in ('assignment-media', 'submissions'));
