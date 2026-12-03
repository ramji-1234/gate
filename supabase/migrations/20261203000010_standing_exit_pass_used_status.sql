-- Both self-verifying EXISTS checks added for standing exit passes
-- (the UPDATE-trigger exception in 20261203000008, and the INSERT-policy
-- exception in 20261203000009) required the matching visitor_passes row
-- to still be status = 'active'. That's wrong for a one-time ("one_visit")
-- exit pass specifically: confirmStandingPassExit claims the pass as
-- 'used' *before* writing the entry_log row, mirroring confirmEntry's own
-- claim-first-so-a-lost-race-can-still-roll-back pattern (entry_log has no
-- delete policy for anyone, so the row can never be undone if written
-- first and the claim loses a race afterwards - claiming first is the
-- only direction that stays recoverable). That left the log write itself
-- always seeing the pass as already 'used' by the time it ran, so the
-- EXISTS check never matched and every one-time standing exit pass
-- without an open visit to close failed with "Could not record the exit".
--
-- Fix: accept 'used' as well as 'active'. This doesn't weaken the check -
-- confirmStandingPassExit already independently re-verifies
-- exitPass.status === 'active' from its own fresh read at the start of
-- the request, before any claim happens, so the only way a pass can be
-- 'used' by the time these checks run is this same request's own prior
-- claim moments earlier. A recurring exit pass never goes through this at
-- all, since it's never claimed as 'used' in the first place.
create or replace function private.protect_entry_log_exit_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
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
          and vp.status in ('active', 'used')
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
$function$;

drop policy if exists "guards and managers write entry log" on public.entry_log;

create policy "guards and managers write entry log"
on public.entry_log
for insert
with check (
  estate_id = private.current_estate_id()
  and private.current_role() = any (array['guard'::text, 'manager'::text])
  and (
    (
      exit_code is null
      and exit_code_generated_at is null
      and exit_confirmed_at is null
      and exit_confirmed_by is null
    )
    or (
      exit_code is not null
      and exit_code_generated_at is not null
      and exit_confirmed_at is not null
      and exit_confirmed_by is not null
      and exit_confirmed_by = auth.uid()
      and exists (
        select 1 from public.visitor_passes vp
        where vp.code = exit_code
          and vp.estate_id = private.current_estate_id()
          and vp.pass_kind = 'exit'
          and vp.status in ('active', 'used')
      )
    )
  )
);
