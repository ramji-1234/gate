-- CodeRabbit finding on the guard/manager branch of 20261203000006's
-- trigger: it checked that an exit code existed before a confirmation
-- could land, but never required exit_confirmed_at and exit_confirmed_by
-- to move together, nor that exit_confirmed_by names the acting guard.
-- A guard could set exit_confirmed_by alone (no confirmation time), or
-- confirm a visit under another profile's id, and once exit_confirmed_at
-- is non-null the row is finalized and can never be corrected.

create or replace function private.protect_entry_log_exit_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.id is distinct from old.id
    or new.estate_id is distinct from old.estate_id
    or new.pass_id is distinct from old.pass_id
    or new.guard_id is distinct from old.guard_id
    or new.time_in is distinct from old.time_in
    or new.result is distinct from old.result
    or new.reason is distinct from old.reason
    or new.created_at is distinct from old.created_at
    or new.house_id is distinct from old.house_id
    or new.approved_by is distinct from old.approved_by
    or new.visitor_name is distinct from old.visitor_name
    or new.visitor_phone is distinct from old.visitor_phone
    or new.vehicle_plate is distinct from old.vehicle_plate
  then
    raise exception 'entry_log is append-only: only exit-tracking columns may be updated';
  end if;

  if old.exit_confirmed_at is not null then
    raise exception 'this visit has already been finalized and cannot be changed further';
  end if;

  if private.current_role() = 'resident' then
    if old.exit_code is not null then
      raise exception 'an exit code has already been generated for this visit';
    end if;
    if new.exit_confirmed_at is distinct from old.exit_confirmed_at
      or new.exit_confirmed_by is distinct from old.exit_confirmed_by
    then
      raise exception 'residents cannot confirm a visitor''s exit';
    end if;
  elsif private.current_role() in ('guard', 'manager') then
    if new.exit_code is distinct from old.exit_code
      or new.exit_code_generated_at is distinct from old.exit_code_generated_at
    then
      raise exception 'guards cannot change a resident''s exit code';
    end if;
    if new.exit_confirmed_at is distinct from old.exit_confirmed_at and old.exit_code is null then
      raise exception 'cannot confirm an exit with no exit code generated';
    end if;
    if (new.exit_confirmed_at is distinct from old.exit_confirmed_at
        or new.exit_confirmed_by is distinct from old.exit_confirmed_by)
      and (new.exit_confirmed_at is null or new.exit_confirmed_by is distinct from auth.uid())
    then
      raise exception 'an exit confirmation must set exit_confirmed_at and exit_confirmed_by to the confirming user';
    end if;
  end if;

  return new;
end;
$$;
