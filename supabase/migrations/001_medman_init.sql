-- =============================================================================
-- MedMan Phase 2 Step 1: Initial Database Schema, RLS Security & Family Linking
-- =============================================================================
-- How to run:
--   1. Open your Supabase project ("MediTrack") -> SQL Editor -> New query.
--   2. Paste this entire file and click "Run".
--   3. Open Security Advisor in Supabase to verify there are no RLS/security errors.
--
-- Safe to re-run (idempotent): uses IF NOT EXISTS, CREATE OR REPLACE, and
-- DROP ... IF EXISTS for policies and triggers.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.households (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  name text not null,
  invite_code text unique not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table if not exists public.medicines (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid references public.households (id) on delete set null,
  name text not null,
  strength text,
  form text,
  category text not null check (category in ('active', 'cabinet')),
  dose_amount numeric,
  times text[] not null default '{}',
  food_timing text,
  ongoing boolean not null default true,
  course_days_remaining int,
  stock numeric not null default 0 check (stock >= 0),
  expiry_month text,
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dose_logs (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid references public.households (id) on delete set null,
  -- ON DELETE SET NULL + snapshot columns preserve Dose History if a medicine is deleted.
  medicine_id uuid references public.medicines (id) on delete set null,
  medicine_name text not null,
  strength text,
  dose_date date not null,
  scheduled_time text not null,
  status text not null check (status in ('taken', 'skipped')),
  taken_amount numeric not null default 0,
  logged_at timestamptz not null default now()
);

-- Helpful indexes for fast lookups and RLS performance.
create index if not exists idx_household_members_user_id
  on public.household_members (user_id);

create index if not exists idx_medicines_user_id
  on public.medicines (user_id);

create index if not exists idx_medicines_household_id
  on public.medicines (household_id);

create index if not exists idx_dose_logs_user_id_date
  on public.dose_logs (user_id, dose_date desc);

create index if not exists idx_dose_logs_household_id_date
  on public.dose_logs (household_id, dose_date desc);

-- -----------------------------------------------------------------------------
-- 2. ENABLE ROW LEVEL SECURITY (RLS) & LEAST-PRIVILEGE TABLE GRANTS
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.medicines enable row level security;
alter table public.dose_logs enable row level security;

-- Lock down all 5 tables first so anon/public have zero access.
revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.households from public, anon, authenticated;
revoke all on table public.household_members from public, anon, authenticated;
revoke all on table public.medicines from public, anon, authenticated;
revoke all on table public.dose_logs from public, anon, authenticated;

-- Grant table privileges only to signed-in users (still strictly gated by RLS below).
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.households to authenticated;
grant select, insert, update, delete on table public.household_members to authenticated;
grant select, insert, update, delete on table public.medicines to authenticated;
grant select, insert, update, delete on table public.dose_logs to authenticated;

-- -----------------------------------------------------------------------------
-- 3. SECURITY DEFINER HELPER & AUTH TRIGGER
-- -----------------------------------------------------------------------------

-- Checks whether the currently signed-in user belongs to the given household.
-- SECURITY DEFINER prevents infinite RLS recursion when policies on
-- household_members, households, medicines, dose_logs, and profiles check membership.
create or replace function public.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members as hm
    where hm.household_id = hid
      and hm.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_household_member(uuid) from public, anon;
grant execute on function public.is_household_member(uuid) to authenticated;

-- Automatically creates a public.profiles row when a new user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '')
  )
  on conflict (id) do update
    set display_name = coalesce(excluded.display_name, public.profiles.display_name);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Keeps public.medicines.updated_at fresh on updates.
create or replace function public.set_medicines_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_medicines_updated_at on public.medicines;
create trigger trg_medicines_updated_at
  before update on public.medicines
  for each row
  execute function public.set_medicines_updated_at();

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY POLICIES (PER OPERATION)
-- -----------------------------------------------------------------------------

-- ---- profiles ----
drop policy if exists "profiles_select_self_or_household" on public.profiles;
create policy "profiles_select_self_or_household"
  on public.profiles
  for select
  to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.household_members as hm
      where hm.user_id = public.profiles.id
        and public.is_household_member(hm.household_id)
    )
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles
  for delete
  to authenticated
  using (id = (select auth.uid()));

-- ---- households ----
-- Non-members can NEVER list or read households directly.
drop policy if exists "households_select_member" on public.households;
create policy "households_select_member"
  on public.households
  for select
  to authenticated
  using (public.is_household_member(id));

drop policy if exists "households_insert_creator" on public.households;
create policy "households_insert_creator"
  on public.households
  for insert
  to authenticated
  with check (created_by = (select auth.uid()));

drop policy if exists "households_update_owner" on public.households;
create policy "households_update_owner"
  on public.households
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.household_members as hm
      where hm.household_id = public.households.id
        and hm.user_id = (select auth.uid())
        and hm.role = 'owner'
    )
  )
  with check (
    exists (
      select 1
      from public.household_members as hm
      where hm.household_id = public.households.id
        and hm.user_id = (select auth.uid())
        and hm.role = 'owner'
    )
  );

drop policy if exists "households_delete_owner" on public.households;
create policy "households_delete_owner"
  on public.households
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.household_members as hm
      where hm.household_id = public.households.id
        and hm.user_id = (select auth.uid())
        and hm.role = 'owner'
    )
  );

-- ---- household_members ----
drop policy if exists "household_members_select_member" on public.household_members;
create policy "household_members_select_member"
  on public.household_members
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_household_member(household_id)
  );

-- Direct inserts/updates are blocked so users cannot bypass invite codes or
-- promote themselves to 'owner'. Use create_household() / join_household_by_code().
drop policy if exists "household_members_insert_via_rpc_only" on public.household_members;
create policy "household_members_insert_via_rpc_only"
  on public.household_members
  for insert
  to authenticated
  with check (false);

drop policy if exists "household_members_update_via_rpc_only" on public.household_members;
create policy "household_members_update_via_rpc_only"
  on public.household_members
  for update
  to authenticated
  using (false)
  with check (false);

-- Members may leave a household by deleting their own membership row.
drop policy if exists "household_members_delete_self" on public.household_members;
create policy "household_members_delete_self"
  on public.household_members
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---- medicines ----
drop policy if exists "medicines_select_own_or_household" on public.medicines;
create policy "medicines_select_own_or_household"
  on public.medicines
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (household_id is not null and public.is_household_member(household_id))
  );

drop policy if exists "medicines_insert_own" on public.medicines;
create policy "medicines_insert_own"
  on public.medicines
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (household_id is null or public.is_household_member(household_id))
  );

drop policy if exists "medicines_update_own" on public.medicines;
create policy "medicines_update_own"
  on public.medicines
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (household_id is null or public.is_household_member(household_id))
  );

drop policy if exists "medicines_delete_own" on public.medicines;
create policy "medicines_delete_own"
  on public.medicines
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---- dose_logs ----
drop policy if exists "dose_logs_select_own_or_household" on public.dose_logs;
create policy "dose_logs_select_own_or_household"
  on public.dose_logs
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (household_id is not null and public.is_household_member(household_id))
  );

drop policy if exists "dose_logs_insert_own" on public.dose_logs;
create policy "dose_logs_insert_own"
  on public.dose_logs
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (household_id is null or public.is_household_member(household_id))
  );

drop policy if exists "dose_logs_update_own" on public.dose_logs;
create policy "dose_logs_update_own"
  on public.dose_logs
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (household_id is null or public.is_household_member(household_id))
  );

drop policy if exists "dose_logs_delete_own" on public.dose_logs;
create policy "dose_logs_delete_own"
  on public.dose_logs
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 5. RPC FUNCTIONS FOR 6-CHARACTER FAMILY CODE LINKING
-- -----------------------------------------------------------------------------

-- Creates a new household with a unique random 6-character code (no O, 0, I, 1)
-- and adds the calling user as the 'owner'.
create or replace function public.create_household(household_name text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_clean_name text;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_display_name text;
  v_household public.households;
  v_attempt int;
  v_i int;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  v_clean_name := nullif(trim(coalesce(household_name, '')), '');
  if v_clean_name is null then
    raise exception 'Family name cannot be empty';
  end if;

  select coalesce(
    nullif(trim(p.display_name), ''),
    nullif(trim(coalesce((select auth.jwt()) -> 'user_metadata' ->> 'display_name', '')), '')
  )
  into v_display_name
  from public.profiles as p
  where p.id = v_user_id;

  -- Fallback if the profile row did not exist yet (e.g., user created before trigger).
  if v_display_name is null then
    v_display_name := nullif(trim(coalesce((select auth.jwt()) -> 'user_metadata' ->> 'display_name', '')), '');
  end if;

  -- Short collision-retry loop to guarantee a unique 6-character invite code.
  for v_attempt in 1..10 loop
    v_code := '';
    for v_i in 1..6 loop
      v_code := v_code || pg_catalog.substr(v_alphabet, pg_catalog.floor(pg_catalog.random() * 32)::int + 1, 1);
    end loop;

    begin
      insert into public.households (name, invite_code, created_by)
      values (v_clean_name, v_code, v_user_id)
      returning * into v_household;
      exit;
    exception
      when unique_violation then
        if v_attempt = 10 then
          raise exception 'Could not generate a unique family code. Please try again.';
        end if;
    end;
  end loop;

  insert into public.household_members (household_id, user_id, display_name, role)
  values (v_household.id, v_user_id, v_display_name, 'owner')
  on conflict (household_id, user_id) do nothing;

  return v_household;
end;
$$;

revoke execute on function public.create_household(text) from public, anon;
grant execute on function public.create_household(text) to authenticated;

-- Joins an existing household using a 6-character invite code (case-insensitive).
create or replace function public.join_household_by_code(code text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_code text;
  v_display_name text;
  v_household public.households;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  v_code := upper(trim(coalesce(code, '')));
  if pg_catalog.length(v_code) <> 6 then
    raise exception 'Please enter a valid 6-character family code';
  end if;

  select *
  into v_household
  from public.households as h
  where h.invite_code = v_code;

  if v_household.id is null then
    raise exception 'Invalid family code. Please double-check and try again.';
  end if;

  select coalesce(
    nullif(trim(p.display_name), ''),
    nullif(trim(coalesce((select auth.jwt()) -> 'user_metadata' ->> 'display_name', '')), '')
  )
  into v_display_name
  from public.profiles as p
  where p.id = v_user_id;

  if v_display_name is null then
    v_display_name := nullif(trim(coalesce((select auth.jwt()) -> 'user_metadata' ->> 'display_name', '')), '');
  end if;

  insert into public.household_members (household_id, user_id, display_name, role)
  values (v_household.id, v_user_id, v_display_name, 'member')
  on conflict (household_id, user_id) do nothing;

  return v_household;
end;
$$;

revoke execute on function public.join_household_by_code(text) from public, anon;
grant execute on function public.join_household_by_code(text) to authenticated;
