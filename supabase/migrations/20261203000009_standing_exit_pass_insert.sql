-- The "guards and managers write entry log" INSERT policy has always
-- required every exit-tracking column to be null on insert, because until
-- now a guard only ever inserted a fresh arrival row and added exit info
-- later via a separate update (governed by the "guards confirm estate
-- exits" policy and the protect_entry_log_exit_updates trigger).
--
-- A standing exit pass with nothing to link to (e.g. a guest who arrived
-- in the resident's own car and so was never logged as their own entry)
-- has no existing row to update - the guard's confirmation has to insert
-- a single, already-closed row in one shot. Add exactly that one carve-out:
-- all four exit-tracking columns set together, by the confirming guard
-- themselves, for a code that independently matches a currently active
-- exit-kind pass in this estate - never trusted from the application
-- alone, same self-verifying pattern as the matching exception already in
-- protect_entry_log_exit_updates (20261203000008_standing_exit_pass.sql).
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
          and vp.status = 'active'
      )
    )
  )
);
