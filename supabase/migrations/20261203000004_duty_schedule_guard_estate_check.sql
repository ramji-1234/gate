-- The manager policy below only checked estate_id and role - never that
-- guard_id itself belongs to that estate - so a direct write (bypassing
-- the server action's own requireEstateGuard re-check) could assign a
-- guard from a different estate. That guard could then read the row back
-- under "guards read own duty schedule", leaking a cross-estate
-- assignment. The exists() subquery runs as the manager's own role, which
-- can already read every profile in their own estate ("read own estate
-- profiles"), so a legitimate guard never fails this check.
drop policy "managers manage estate duty schedule" on public.duty_schedule;

create policy "managers manage estate duty schedule"
  on public.duty_schedule for all
  using (estate_id = private.current_estate_id() and private.current_role() = 'manager')
  with check (
    estate_id = private.current_estate_id()
    and private.current_role() = 'manager'
    and exists (
      select 1 from public.profiles p
      where p.id = guard_id
        and p.estate_id = duty_schedule.estate_id
        and p.role = 'guard'
    )
  );
