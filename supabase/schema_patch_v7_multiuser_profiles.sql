-- ==============================================================================
-- College System (Kuliah Hub) — Schema Patch V7: Standalone Multi-User Profiles
-- ==============================================================================
-- Adds self-serve academic profile fields, cross-device portal links, an
-- onboarding flag, and RLS/handler hardening for multi-user (SaaS-ready) use.
-- Fully idempotent: safe to re-run on an existing database.
-- Apply remotely with: supabase db push --remote  (never against local DB)
-- ==============================================================================

-- ---------- 1. Neutral defaults for brand-new accounts ----------
alter table public.profiles
  alter column university drop default;

-- ---------- 2. New profile columns ----------
alter table public.profiles
  add column if not exists program text;

alter table public.profiles
  add column if not exists target_graduation_sks int not null default 144;

alter table public.profiles
  add column if not exists campus_portals jsonb not null default '[]'::jsonb;

alter table public.profiles
  add column if not exists onboarding_completed boolean not null default false;

-- Range guard for the graduation target (re-added idempotently).
alter table public.profiles
  drop constraint if exists profiles_target_graduation_sks_check;

alter table public.profiles
  add constraint profiles_target_graduation_sks_check
  check (target_graduation_sks between 20 and 300);

-- ---------- 3. Backfill ----------
-- (a) Auth accounts without a profile row get one. Existing semesters imply the
--     account already calibrated its academic setup, so onboarding is skipped.
insert into public.profiles (id, full_name, onboarding_completed)
select
  u.id,
  u.raw_user_meta_data->>'full_name',
  exists (select 1 from public.semesters s where s.user_id = u.id)
from auth.users u
on conflict (id) do nothing;

-- (b) Legacy users holding semesters are treated as already onboarded so the
--     client guard never traps them in the /onboarding flow.
update public.profiles p
set onboarding_completed = true
where onboarding_completed = false
  and exists (select 1 from public.semesters s where s.user_id = p.id);

-- ---------- 4. RLS hardening for public.profiles ----------
alter table public.profiles enable row level security;

drop policy if exists "own profile" on public.profiles;
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, insert, update on public.profiles to authenticated;

-- ---------- 5. Signup trigger ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==============================================================================
-- End of patch V7
-- ==============================================================================
