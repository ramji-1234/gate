-- Three confirmed, exploitable RLS holes found in code review and
-- reproduced live via the app's own anon key + a real resident session.
--
-- Postgres combines the WITH CHECK clauses of every permissive policy
-- that applies to a command, not just the one whose USING clause
-- selected the row for update. Two existing policies only restricted
-- USING by role and left WITH CHECK open to anyone in the same estate,
-- which let a resident's own update (selected via "residents cancel own
-- passes" / "update own profile") also satisfy these other policies'
-- WITH CHECK, defeating the restriction those policies' own USING
-- clauses implied:
--
-- 1. "guards and managers update passes in estate" - a resident could
--    reactivate their own cancelled/used pass, extend valid_until
--    indefinitely, or widen the arrival window - exactly what
--    "residents cancel own passes" (never re-activate) forbids.
-- 2. "managers update estate profiles" - same shape of bug, though not
--    the one that let the escalation below through.
--
-- 3. "update own profile" had no column restriction beyond
--    id = auth.uid(), so any signed-in user could update their own
--    `role`, `estate_id`, or `house_id` directly - reproduced live as a
--    resident self-promoting to 'manager'. RLS policies can't compare
--    old vs. new column values on their own, so this is closed with a
--    trigger instead: role/estate_id can never change through a normal
--    (non-admin) update, and house_id can only change when a manager is
--    editing someone else's profile within their own estate (the one
--    legitimate case - src/app/manager/residents/actions.ts), never
--    when editing your own row.

drop policy "guards and managers update passes in estate" on public.visitor_passes;
create policy "guards and managers update passes in estate"
  on public.visitor_passes for update
  using (estate_id = private.current_estate_id() and private.current_role() in ('guard', 'manager'))
  with check (estate_id = private.current_estate_id() and private.current_role() in ('guard', 'manager'));

drop policy "managers update estate profiles" on public.profiles;
create policy "managers update estate profiles"
  on public.profiles for update
  using (estate_id = private.current_estate_id() and private.current_role() = 'manager')
  with check (estate_id = private.current_estate_id() and private.current_role() = 'manager');

create or replace function private.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'role cannot be changed this way';
  end if;
  if new.estate_id is distinct from old.estate_id then
    raise exception 'estate_id cannot be changed this way';
  end if;
  if new.house_id is distinct from old.house_id then
    if not (private.current_role() = 'manager' and old.id <> auth.uid()) then
      raise exception 'house_id can only be changed by a manager editing someone else''s profile';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_privileged_columns on public.profiles;
create trigger protect_profile_privileged_columns
  before update on public.profiles
  for each row execute function private.protect_profile_privileged_columns();

-- Closing the "guards and managers update passes in estate" hole above
-- also removed the only thing that was letting a resident's own arrival-
-- time edit (updateArrivalWindow, src/app/resident/actions.ts) pass WITH
-- CHECK at all - there was never a real policy for it, it only worked by
-- riding the same hole. Replace "residents cancel own passes" with a
-- policy that covers both real resident actions (cancel, or edit the
-- arrival window), and use a trigger - same reasoning as the profiles
-- one above - to pin down exactly what a resident may change, since
-- WITH CHECK alone can't compare the old and new row.
drop policy "residents cancel own passes" on public.visitor_passes;
create policy "residents update own pass"
  on public.visitor_passes for update
  using (resident_id = auth.uid() and private.current_role() = 'resident')
  with check (resident_id = auth.uid() and status in ('active', 'cancelled'));

create or replace function private.protect_visitor_pass_resident_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' or private.current_role() <> 'resident' then
    return new;
  end if;

  if new.estate_id is distinct from old.estate_id
    or new.house_id is distinct from old.house_id
    or new.resident_id is distinct from old.resident_id
    or new.code is distinct from old.code
    or new.pass_type is distinct from old.pass_type
    or new.valid_from is distinct from old.valid_from
    or new.valid_until is distinct from old.valid_until
    or new.visitor_name is distinct from old.visitor_name
    or new.visitor_phone is distinct from old.visitor_phone
    or new.vehicle_plate is distinct from old.vehicle_plate
    or new.recurring_days is distinct from old.recurring_days
  then
    raise exception 'residents can only cancel their own pass or edit its arrival window';
  end if;

  if new.status is distinct from old.status and not (old.status = 'active' and new.status = 'cancelled') then
    raise exception 'residents can only cancel an active pass, never change its status any other way';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_visitor_pass_resident_updates on public.visitor_passes;
create trigger protect_visitor_pass_resident_updates
  before update on public.visitor_passes
  for each row execute function private.protect_visitor_pass_resident_updates();
