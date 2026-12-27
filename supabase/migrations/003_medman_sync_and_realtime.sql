-- =============================================================================
-- MedMan Phase 2 Step 2: Live Sync RLS, Indexes & Realtime Publication
-- =============================================================================
-- Safe to re-run (idempotent): uses DROP POLICY IF EXISTS, CREATE INDEX IF NOT
-- EXISTS, and a guarded DO block for supabase_realtime publication membership.
-- Leaves 001_medman_init.sql and 002_leave_delete_household.sql untouched.
-- Keeps Row Level Security (RLS) enabled on every table.
-- =============================================================================

-- Ensure RLS stays enabled on all sync tables.
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.medicines enable row level security;
alter table public.dose_logs enable row level security;

-- -----------------------------------------------------------------------------
-- 1. CLEAN RLS POLICIES ON public.medicines
-- -----------------------------------------------------------------------------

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

-- -----------------------------------------------------------------------------
-- 2. CLEAN RLS POLICIES ON public.dose_logs
-- -----------------------------------------------------------------------------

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
-- 3. INDEXES (including missing FK covering indexes flagged by Advisor)
-- -----------------------------------------------------------------------------

create index if not exists idx_medicines_user_id
  on public.medicines (user_id);

create index if not exists idx_medicines_household_id
  on public.medicines (household_id);

create index if not exists idx_dose_logs_user_id
  on public.dose_logs (user_id);

create index if not exists idx_dose_logs_household_id
  on public.dose_logs (household_id);

create index if not exists idx_dose_logs_user_id_date
  on public.dose_logs (user_id, dose_date desc);

create index if not exists idx_dose_logs_medicine_id
  on public.dose_logs (medicine_id);

create index if not exists idx_households_created_by
  on public.households (created_by);

-- -----------------------------------------------------------------------------
-- 4. SUPABASE REALTIME PUBLICATION (idempotent)
-- -----------------------------------------------------------------------------

do $$
declare
  v_table text;
begin
  if not exists (
    select 1
    from pg_catalog.pg_publication
    where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;

  foreach v_table in array array['medicines', 'dose_logs', 'household_members', 'households'] loop
    if not exists (
      select 1
      from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table
    ) then
      execute pg_catalog.format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end;
$$;

notify pgrst, 'reload schema';
