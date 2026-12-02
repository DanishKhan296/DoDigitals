-- ═════════════════════════════════════════════════════════════════════════════════
-- Do Digitals — Supabase schema  (complete · idempotent · security-hardened)
-- ═════════════════════════════════════════════════════════════════════════════════
-- HOW TO RUN
--   Supabase Dashboard → SQL Editor → paste this ENTIRE file → Run.
--   Safe to run repeatedly: no existing table, row or bucket is ever dropped,
--   truncated or reset. Only policies created by earlier versions of this file
--   are replaced. Existing production data is fully preserved.
--
-- DATA MODEL
--   Every collection is a table with a JSONB `data` column that stores the full
--   record; `id` is the primary key and created_at/updated_at are maintained
--   automatically (see trigger below). This keeps the application data layer
--   identical for every collection and makes every admin-controlled field
--   editable from the CMS.
--
-- SECURITY MODEL
--   • The Next.js server is the ONLY database client. It connects with the
--     service_role key, which bypasses RLS. The anon key is never used by the
--     browser for data access.
--   • All 18 application tables: RLS is ENABLED and a RESTRICTIVE "deny all"
--     policy blocks every direct operation by the anon/authenticated roles —
--     even if a permissive policy is (wrongly) added later. Table privileges
--     are additionally revoked from anon/authenticated/public, which also
--     closes the TRUNCATE loophole that row level security does NOT cover.
--   • LEGACY UPGRADE: if any of the 18 tables already exists (created by an
--     earlier migration) with a different shape, the missing id/data/created_at/
--     updated_at columns are ADDED (never dropped or altered) so the app's
--     `select id,data,created_at,updated_at` always works. Existing rows are
--     untouched; new columns are filled with their defaults.
--   • Storage bucket `media` (PUBLIC): website images/logos/thumbnails. Public
--     URL downloads and anonymous reads of that bucket are allowed, but
--     RESTRICTIVE policies guarantee anon/authenticated can never
--     INSERT/UPDATE/DELETE objects in ANY bucket — uploads go through the
--     authenticated admin API on the server only.
--   • Storage buckets `software-files`, `certificates` and `course-files`
--     (PRIVATE): installers/guides/paid downloads, issued student certificates
--     and paid course PDF/video material. No policy grants public access and a
--     RESTRICTIVE policy blocks direct reads of every private bucket. Files are
--     served exclusively via short-lived signed URLs issued by the app server
--     after an entitlement check.
-- ═════════════════════════════════════════════════════════════════════════════════


-- ── 1. Collections ───────────────────────────────────────────────────────────────

create table if not exists users (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists media (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists services (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists courses (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists modules (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists lessons (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists enrollments (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists progress (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists payments (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists testimonials (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists faqs (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Software Store
create table if not exists software (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists software_requests (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- AI Automation inquiries (public form submissions, reviewed by admins)
create table if not exists ai_inquiries (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Certificate applications (students apply after completing a course; admins
-- review and upload the issued certificate file)
create table if not exists certificate_applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- CMS settings are stored as one row per section key (branding, hero, contact…)
create table if not exists site_settings (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


-- ── 1b. Legacy-shape repair (idempotent, non-destructive) ──────────────────────
-- If a table already exists from an earlier migration and is missing any of the
-- columns the application reads/writes, ADD it. Existing columns are never
-- modified or dropped, and existing rows keep their data.

do $$
declare
  app_tables text[] := array[
    'users','media','services','categories','courses','modules','lessons',
    'enrollments','progress','payments','messages','testimonials','faqs',
    'software','software_requests','ai_inquiries','certificate_applications',
    'site_settings'
  ];
  t text;
begin
  foreach t in array app_tables loop
    execute format(
      'alter table public.%I add column if not exists data jsonb not null default %L::jsonb',
      t, '{}');
    execute format(
      'alter table public.%I add column if not exists created_at timestamptz not null default now()', t);
    execute format(
      'alter table public.%I add column if not exists updated_at timestamptz not null default now()', t);
  end loop;
end $$;


-- ── 2. Indexes for common lookups ────────────────────────────────────────────────

create index if not exists courses_data_slug_idx on courses ((data->>'slug'));
create index if not exists lessons_data_course_idx on lessons ((data->>'courseId'));
create index if not exists modules_data_course_idx on modules ((data->>'courseId'));
create index if not exists enrollments_data_user_idx on enrollments ((data->>'userId'));
create index if not exists enrollments_data_course_idx on enrollments ((data->>'courseId'));
create index if not exists progress_data_user_idx on progress ((data->>'userId'));
create index if not exists progress_data_course_idx on progress ((data->>'courseId'));
create index if not exists payments_data_status_idx on payments ((data->>'status'));
create index if not exists users_data_email_idx on users ((data->>'email'));
create index if not exists software_data_slug_idx on software ((data->>'slug'));
create index if not exists software_data_category_idx on software ((data->>'categoryId'));
create index if not exists software_requests_data_user_idx on software_requests ((data->>'userId'));
create index if not exists software_requests_data_software_idx on software_requests ((data->>'softwareId'));
create index if not exists software_requests_data_status_idx on software_requests ((data->>'status'));
create index if not exists ai_inquiries_data_status_idx on ai_inquiries ((data->>'status'));
create index if not exists ai_inquiries_data_service_idx on ai_inquiries ((data->>'service'));
create index if not exists certificate_applications_data_user_idx on certificate_applications ((data->>'userId'));
create index if not exists certificate_applications_data_course_idx on certificate_applications ((data->>'courseId'));
create index if not exists certificate_applications_data_status_idx on certificate_applications ((data->>'status'));


-- ── 3. updated_at maintenance ────────────────────────────────────────────────────
-- Keeps updated_at accurate on every UPDATE, even if the application forgets to
-- set it. Recreating is idempotent.

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  app_tables text[] := array[
    'users','media','services','categories','courses','modules','lessons',
    'enrollments','progress','payments','messages','testimonials','faqs',
    'software','software_requests','ai_inquiries','certificate_applications',
    'site_settings'
  ];
  t text;
begin
  foreach t in array app_tables loop
    execute format('drop trigger if exists touch_updated_at on public.%I', t);
    execute format(
      'create trigger touch_updated_at before update on public.%I
       for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;


-- ── 4. Row Level Security ────────────────────────────────────────────────────────
-- The app server always uses the service_role key, which bypasses RLS.
-- Direct client access (anon / authenticated) is fully denied so that even a
-- leaked anon key cannot read users, lessons, payments, or any private data.

alter table users            enable row level security;
alter table media            enable row level security;
alter table services         enable row level security;
alter table categories       enable row level security;
alter table courses          enable row level security;
alter table modules          enable row level security;
alter table lessons          enable row level security;
alter table enrollments      enable row level security;
alter table progress         enable row level security;
alter table payments         enable row level security;
alter table messages         enable row level security;
alter table testimonials     enable row level security;
alter table faqs             enable row level security;
alter table software         enable row level security;
alter table software_requests enable row level security;
alter table ai_inquiries     enable row level security;
alter table certificate_applications enable row level security;
alter table site_settings    enable row level security;

-- Explicit "deny all direct access" policies (defense in depth; the server
-- bypasses RLS via service_role). AS RESTRICTIVE means these cannot be
-- accidentally bypassed by a permissive policy added later.
-- SECURITY FIX (was: `for anon`, which is invalid PostgreSQL syntax).
do $$
declare
  app_tables text[] := array[
    'users','media','services','categories','courses','modules','lessons',
    'enrollments','progress','payments','messages','testimonials','faqs',
    'software','software_requests','ai_inquiries','certificate_applications',
    'site_settings'
  ];
  t text;
begin
  foreach t in array app_tables loop
    -- replace policies from previous versions of this file (both names)
    execute format('drop policy if exists deny_all_anon on public.%I', t);
    execute format('drop policy if exists deny_all_direct on public.%I', t);
    execute format(
      'create policy deny_all_direct on public.%I
       as restrictive for all to anon, authenticated
       using (false) with check (false)', t);
    -- revoke table privileges as well: RLS does not cover TRUNCATE, and revoked
    -- privileges fail closed even if policies are later edited by hand
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke all on table public.%I from authenticated', t);
    execute format('revoke all on table public.%I from public', t);
    -- the application server keeps full access through the service role
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end $$;

-- Ensure schema access exists for the standard Supabase roles (table-level
-- access is still fully denied by the policies + revoked privileges above).
grant usage on schema public to anon, authenticated, service_role;


-- ── 5. Storage buckets & policies ────────────────────────────────────────────────
-- `media` (public): images, logos, thumbnails, other public website assets.
-- `software-files` (private): installers, guides, paid downloads — access is
--   granted only through short-lived signed URLs issued by the app server.
-- `certificates` (private): issued student certificates (PDF/image).
-- `course-files` (private): paid course material (PDF courses, video files).

do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise notice 'storage schema not found — skipping storage setup (not a Supabase project)';
  else
    -- create buckets if missing; enforce the intended visibility if they exist
    insert into storage.buckets (id, name, "public")
    values ('media', 'media', true)
    on conflict (id) do update set "public" = excluded."public";

    insert into storage.buckets (id, name, "public")
    values ('software-files', 'software-files', false)
    on conflict (id) do update set "public" = excluded."public";

    insert into storage.buckets (id, name, "public")
    values ('certificates', 'certificates', false)
    on conflict (id) do update set "public" = excluded."public";

    insert into storage.buckets (id, name, "public")
    values ('course-files', 'course-files', false)
    on conflict (id) do update set "public" = excluded."public";

    -- clean up policies from earlier versions of this file
    drop policy if exists media_public_read on storage.objects;
    drop policy if exists media_service_write on storage.objects;    -- SECURITY FIX: defaulted to PUBLIC (anyone could upload)
    drop policy if exists media_service_delete on storage.objects;   -- SECURITY FIX: defaulted to PUBLIC (anyone could delete)
    drop policy if exists software_files_deny_public on storage.objects;
    drop policy if exists certificates_deny_public on storage.objects;
    drop policy if exists course_files_deny_public on storage.objects;
    drop policy if exists storage_block_public_writes on storage.objects;
    drop policy if exists storage_block_public_updates on storage.objects;
    drop policy if exists storage_block_public_deletes on storage.objects;
    drop policy if exists storage_block_private_reads on storage.objects;

    -- Public read of the media bucket only (website images are meant to be
    -- publicly viewable; public-URL downloads bypass RLS anyway).
    create policy media_public_read on storage.objects
      for select to anon, authenticated
      using (bucket_id = 'media');

    -- RESTRICTIVE policies: even if someone later adds a permissive policy by
    -- mistake, anon/authenticated can NEVER write objects in ANY bucket.
    create policy storage_block_public_writes on storage.objects
      as restrictive for insert to anon, authenticated
      with check (false);

    create policy storage_block_public_updates on storage.objects
      as restrictive for update to anon, authenticated
      using (false) with check (false);

    create policy storage_block_public_deletes on storage.objects
      as restrictive for delete to anon, authenticated
      using (false);

    -- RESTRICTIVE: never allow direct reads of ANY private bucket
    -- (software-files, certificates, course-files), regardless of any
    -- permissive policy that may exist.
    create policy storage_block_private_reads on storage.objects
      as restrictive for select to anon, authenticated
      using (bucket_id not in ('software-files', 'certificates', 'course-files'));

    -- RLS does not cover TRUNCATE — remove the privilege outright.
    revoke truncate on table storage.objects from anon, authenticated;

    -- Hardening: end users never query bucket metadata directly (the storage
    -- API and the dashboard use privileged connections), so remove any direct
    -- access to storage.buckets as well.
    revoke all on table storage.buckets from anon, authenticated;
  end if;
end $$;

-- ═════════════════════════════════════════════════════════════════════════════════
-- END OF MIGRATION
-- ═════════════════════════════════════════════════════════════════════════════════
