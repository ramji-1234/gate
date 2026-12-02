-- A resident can also read entry log rows where they were the one who
-- approved a visitor by phone (manual entry, no pass involved), so they
-- can see "Approved at the gate" entries on their own home screen.
create policy "residents read own approved manual entries"
  on public.entry_log
  for select
  to public
  using (
    estate_id = private.current_estate_id()
    and private.current_role() = 'resident'
    and approved_by = auth.uid()
  );
