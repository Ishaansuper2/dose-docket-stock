-- =============================================================================
-- MedMan Phase 2 Step 2: Delete Family & Leave Family RPCs
-- =============================================================================
-- Safe to re-run (idempotent): uses CREATE OR REPLACE FUNCTION and explicit
-- REVOKE/GRANT permissions.
-- Keeps RLS enabled on all tables and leaves 001_medman_init.sql untouched.
-- =============================================================================

-- Deletes a household (owner only). Cascades public.household_members and sets
-- household_id = null on any public.medicines / public.dose_logs rows linked
-- to it, so nobody's medicines or dose history are deleted.
create or replace function public.delete_household(target_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if target_household_id is null then
    raise exception 'Invalid family circle ID';
  end if;

  -- Lock the target household row to avoid races with concurrent leave/delete calls.
  perform 1
  from public.households as h
  where h.id = target_household_id
  for update;

  if not found then
    raise exception 'Family circle not found';
  end if;

  if not exists (
    select 1
    from public.household_members as hm
    where hm.household_id = target_household_id
      and hm.user_id = v_user_id
      and hm.role = 'owner'
  ) then
    raise exception 'Only the family owner can delete this family circle';
  end if;

  delete from public.households as h
  where h.id = target_household_id;
end;
$$;

revoke execute on function public.delete_household(uuid) from public, anon;
grant execute on function public.delete_household(uuid) to authenticated;

-- Removes the calling user from a household and clears household_id on their
-- own medicines and dose_logs for that household.
-- If the caller is the owner and is the only member left, deletes the household
-- automatically; if other members remain, asks the owner to use "Delete Family".
create or replace function public.leave_household(target_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_role text;
  v_member_count int;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if target_household_id is null then
    raise exception 'Invalid family circle ID';
  end if;

  -- Lock the household row to prevent concurrent membership races.
  perform 1
  from public.households as h
  where h.id = target_household_id
  for update;

  if not found then
    raise exception 'Family circle not found';
  end if;

  select hm.role
  into v_role
  from public.household_members as hm
  where hm.household_id = target_household_id
    and hm.user_id = v_user_id;

  if v_role is null then
    raise exception 'You are not a member of this family circle';
  end if;

  select pg_catalog.count(*)::int
  into v_member_count
  from public.household_members as hm
  where hm.household_id = target_household_id;

  if v_role = 'owner' then
    if v_member_count > 1 then
      raise exception 'Other members are still in this family circle. Use "Delete Family" instead.';
    end if;

    -- Sole owner leaving: delete household (ON DELETE SET NULL unlinks medicines/dose_logs).
    delete from public.households as h
    where h.id = target_household_id;
    return;
  end if;

  update public.medicines as m
  set household_id = null
  where m.user_id = v_user_id
    and m.household_id = target_household_id;

  update public.dose_logs as dl
  set household_id = null
  where dl.user_id = v_user_id
    and dl.household_id = target_household_id;

  delete from public.household_members as hm
  where hm.household_id = target_household_id
    and hm.user_id = v_user_id;
end;
$$;

revoke execute on function public.leave_household(uuid) from public, anon;
grant execute on function public.leave_household(uuid) to authenticated;

notify pgrst, 'reload schema';
