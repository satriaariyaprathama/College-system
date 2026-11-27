-- ==============================================================================
-- College System (Kuliah Hub) — Schema Patch V6: Per-User Nexus Link Tokens
-- ==============================================================================

create table if not exists public.nexus_link_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Nexus OS',
  token_hash text not null unique,
  token_prefix text not null,
  scopes text[] not null default array['pulse:read', 'actions:write'],
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_nexus_link_tokens_user
  on public.nexus_link_tokens (user_id, created_at desc);

create index if not exists idx_nexus_link_tokens_active_hash
  on public.nexus_link_tokens (token_hash)
  where revoked_at is null;

alter table public.nexus_link_tokens enable row level security;

drop policy if exists "nexus_tokens_select_own" on public.nexus_link_tokens;
create policy "nexus_tokens_select_own" on public.nexus_link_tokens
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "nexus_tokens_insert_own" on public.nexus_link_tokens;
create policy "nexus_tokens_insert_own" on public.nexus_link_tokens
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "nexus_tokens_update_own" on public.nexus_link_tokens;
create policy "nexus_tokens_update_own" on public.nexus_link_tokens
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "nexus_tokens_delete_own" on public.nexus_link_tokens;
create policy "nexus_tokens_delete_own" on public.nexus_link_tokens
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.nexus_link_tokens to authenticated;
grant all privileges on public.nexus_link_tokens to service_role;
