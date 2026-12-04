-- Lets a resident generate a one-time exit code for a visit that has
-- already been logged as "allowed" (the visitor is on the property), and a
-- guard check and confirm that code at the gate when the visitor leaves -
-- mirroring the pass-code check/confirm flow already used for entry.

alter table public.entry_log
  add column exit_code text check (exit_code ~ '^[0-9]{6}$'),
  add column exit_code_generated_at timestamptz,
  add column exit_confirmed_at timestamptz,
  add column exit_confirmed_by uuid references public.profiles (id) on delete set null;

-- Mirrors visitor_passes_active_code_per_estate: scoped to only the rows
-- where the code is currently actionable (generated but not yet confirmed
-- as exited), so a finalized visit's code can't block a collision check and
-- can be freely reused by chance later.
create unique index entry_log_active_exit_code_per_estate
  on public.entry_log (estate_id, exit_code)
  where exit_code is not null and exit_confirmed_at is null;

-- residents: can set an exit code on their own visit, once, while it's
-- still open (allowed-in, not yet exited). Column-level limits (only an
-- unset exit_code may be set; nothing else may change) are enforced by the
-- trigger below, not by WITH CHECK alone - RLS can't compare old vs. new
-- column values.
create policy "residents generate own visit exit code"
  on public.entry_log for update
  using (
    private.current_role() = 'resident'
    and result = 'allowed'
    and pass_id in (select id from public.visitor_passes where resident_id = auth.uid())
  )
  with check (
    private.current_role() = 'resident'
    and result = 'allowed'
    and pass_id in (select id from public.visitor_passes where resident_id = auth.uid())
  );

-- guards/managers: can confirm an exit in their own estate. Same column-
-- level limits by trigger: this may only ever set exit_confirmed_at/
-- exit_confirmed_by, never touch the audit columns or the exit code itself.
create policy "guards confirm estate exits"
  on public.entry_log for update
  using (estate_id = private.current_estate_id() and private.current_role() in ('guard', 'manager'))
  with check (estate_id = private.current_estate_id() and private.current_role() in ('guard', 'manager'));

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

  -- entry_log is an append-only audit log - every column that existed
  -- before this feature stays permanently locked. Only the four
  -- exit-tracking columns below may ever change after insert.
  if new.estate_id is distinct from old.estate_id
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

drop trigger if exists protect_entry_log_exit_updates on public.entry_log;
create trigger protect_entry_log_exit_updates
  before update on public.entry_log
  for each row execute function private.protect_entry_log_exit_updates();
