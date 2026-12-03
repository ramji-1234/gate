-- Lets a resident create a standing EXIT pass (one-time or recurring, same
-- as an entry pass) instead of having to generate a fresh one-time exit
-- code after every single arrival. Solves two real gaps:
--   1. A guest making several round trips during a multi-day stay (e.g.
--      into town and back) needs the resident to hand-generate a new exit
--      code before every departure today. A recurring exit pass works the
--      whole stay, like a recurring entry pass already does.
--   2. A guest who arrived inside the resident's own car was never logged
--      as their own entry, so generateExitCode (which requires an existing
--      "allowed, not yet exited" entry_log row) can never issue them a
--      code. A standing exit pass has no such requirement.
--
-- An exit pass may optionally be linked to a specific entry pass
-- (linked_pass_id), so that using it can close out that guest's current
-- logged visit (flipping it from "still inside" to "departed") instead of
-- only ever recording a brand new, unpaired exit event.

alter table public.visitor_passes
  add column pass_kind text not null default 'entry' check (pass_kind in ('entry', 'exit')),
  add column linked_pass_id uuid references public.visitor_passes (id) on delete set null;

alter table public.visitor_passes
  add constraint linked_pass_only_on_exit check (pass_kind = 'exit' or linked_pass_id is null);

-- The existing visitor_passes_active_code_per_estate unique index already
-- covers these new rows unchanged (same table, same code/status columns),
-- so an active exit-pass code can't collide with an active entry-pass code
-- either - one shared code namespace per estate, exactly like today.

create or replace function private.check_linked_pass()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.linked_pass_id is null then
    return new;
  end if;

  if new.linked_pass_id = new.id then
    raise exception 'a pass cannot be linked to itself';
  end if;

  if not exists (
    select 1
    from public.visitor_passes linked
    where linked.id = new.linked_pass_id
      and linked.pass_kind = 'entry'
      and linked.estate_id = new.estate_id
      and linked.resident_id = new.resident_id
      and linked.status = 'active'
  ) then
    raise exception 'linked_pass_id must reference one of your own active entry passes in this estate';
  end if;

  return new;
end;
$$;

create trigger check_linked_pass_trigger
  before insert or update on public.visitor_passes
  for each row
  execute function private.check_linked_pass();

-- Extends 20261203000007's confirm-guard hardening: a guard/manager could
-- never set a visit's exit_code (only a resident could, via
-- generateExitCode, one time). A standing exit pass needs a guard to be
-- able to close out an existing "still inside" visit in one step, without
-- the resident having pressed "generate exit code" for that specific
-- visit - the standing pass itself is the resident's advance
-- authorization. The one new exception: a guard may set exit_code
-- (from null) together with exit_confirmed_at/by in the same update, but
-- only to a value that independently checks out, right here, as the code
-- of a currently-active pass_kind = 'exit' pass in the same estate. This
-- isn't trusted from the calling application code - the trigger re-checks
-- it itself - so it can't be used to set exit_code to anything else.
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
    if new.exit_code is distinct from old.exit_code then
      if old.exit_code is not null then
        raise exception 'guards cannot change a resident''s exit code';
      end if;
      if new.exit_code is not null and not exists (
        select 1
        from public.visitor_passes vp
        where vp.code = new.exit_code
          and vp.estate_id = new.estate_id
          and vp.pass_kind = 'exit'
          and vp.status = 'active'
      ) then
        raise exception 'guards cannot change a resident''s exit code';
      end if;
    end if;

    if new.exit_confirmed_at is distinct from old.exit_confirmed_at
      and old.exit_code is null
      and new.exit_code is null
    then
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
