-- Lets a resident swipe away a gate-approval entry from their own home
-- screen without touching the underlying record: managers and guards
-- still see it in the log/shift log exactly as before, since those
-- queries never filter on this column.
alter table public.entry_log add column resident_dismissed boolean not null default false;

create policy "residents dismiss their own approved manual entries"
  on public.entry_log
  for update
  to public
  using (
    estate_id = private.current_estate_id()
    and private.current_role() = 'resident'
    and approved_by = auth.uid()
  )
  with check (
    estate_id = private.current_estate_id()
    and private.current_role() = 'resident'
    and approved_by = auth.uid()
  );
