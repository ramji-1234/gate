-- Two gaps found in review of the exit-code migration above, after it had
-- already been applied live:
--
-- 1. The append-only trigger locked every pre-existing column except its
--    own primary key - a resident's "generate own visit exit code" update
--    could silently rewrite entry_log.id alongside the exit code, breaking
--    a guard's in-flight check against the old id and corrupting the audit
--    row's identity.
-- 2. The guard/manager INSERT policy only checked estate + role, never
--    that the four exit-tracking columns were left unset. The lockdown
--    trigger only runs BEFORE UPDATE, so a guard could insert a row with
--    its own exit_code already set - an open exit code nobody generated.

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
  end if;

  return new;
end;
$$;

-- current_estate_id()/current_role() were moved from public to private by
-- 20261201000003_harden_helper_functions.sql, so the recreated policy below
-- must call the private.* versions - the public.* names no longer exist.
drop policy "guards and managers write entry log" on public.entry_log;
create policy "guards and managers write entry log"
  on public.entry_log for insert
  with check (
    estate_id = private.current_estate_id()
    and private.current_role() in ('guard', 'manager')
    and exit_code is null
    and exit_code_generated_at is null
    and exit_confirmed_at is null
    and exit_confirmed_by is null
  );
