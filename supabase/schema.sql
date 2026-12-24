-- =============================================================================
-- BlueOrbit Links & APK Hub — Supabase Schema & RLS Policies
-- Run once in your Supabase SQL Editor.
-- Safe to expose VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY publicly!
-- =============================================================================

-- 1. Admin allowlist (only users listed here can upload/disable/delete APKs)
create table if not exists public.apk_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.apk_admins enable row level security;

create or replace function public.is_apk_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.apk_admins where user_id = auth.uid()
  );
$$;

drop policy if exists "Admins can view self" on public.apk_admins;
create policy "Admins can view self"
  on public.apk_admins for select
  using (auth.uid() = user_id);

-- 2. Releases table (publicly readable, admin-only writes)
create table if not exists public.apk_releases (
  id uuid primary key default gen_random_uuid(),
  app_slug text not null,
  app_name text not null,
  package_name text not null,
  version_name text not null,
  version_code integer not null default 1,
  min_sdk integer,
  target_sdk integer,
  permissions text[] not null default '{}',
  changelog text,
  file_size_bytes bigint not null default 0,
  storage_path text,
  apk_url text,
  icon_url text,
  status text not null default 'active' check (status in ('active', 'deprecated')),
  deprecated_at timestamptz,
  deprecated_reason text,
  released_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_apk_releases_slug_status
  on public.apk_releases (app_slug, status, released_at desc);

alter table public.apk_releases enable row level security;

drop policy if exists "Public can view apk releases" on public.apk_releases;
create policy "Public can view apk releases"
  on public.apk_releases for select
  using (true);

drop policy if exists "Admins can insert apk releases" on public.apk_releases;
create policy "Admins can insert apk releases"
  on public.apk_releases for insert
  with check (public.is_apk_admin());

drop policy if exists "Admins can update apk releases" on public.apk_releases;
create policy "Admins can update apk releases"
  on public.apk_releases for update
  using (public.is_apk_admin())
  with check (public.is_apk_admin());

drop policy if exists "Admins can delete apk releases" on public.apk_releases;
create policy "Admins can delete apk releases"
  on public.apk_releases for delete
  using (public.is_apk_admin());

-- 3. Public Storage bucket for APKs (only latest APK kept; free tier limit is 50MB/file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'apks',
  'apks',
  true,
  52428800,
  array['application/vnd.android.package-archive', 'application/octet-stream', 'application/zip']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 52428800;

drop policy if exists "Public can download APKs" on storage.objects;
create policy "Public can download APKs"
  on storage.objects for select
  using (bucket_id = 'apks');

drop policy if exists "Admins can upload APKs" on storage.objects;
create policy "Admins can upload APKs"
  on storage.objects for insert
  with check (bucket_id = 'apks' and public.is_apk_admin());

drop policy if exists "Admins can update APKs" on storage.objects;
create policy "Admins can update APKs"
  on storage.objects for update
  using (bucket_id = 'apks' and public.is_apk_admin());

drop policy if exists "Admins can delete APKs" on storage.objects;
create policy "Admins can delete APKs"
  on storage.objects for delete
  using (bucket_id = 'apks' and public.is_apk_admin());

-- 4. After signing up your admin email in Supabase Auth, run this once:
-- insert into public.apk_admins (user_id, email)
-- select id, email from auth.users where email = 'arghya.open7@gmail.com'
-- on conflict (user_id) do nothing;
