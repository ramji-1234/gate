-- Residents need to see when their own visitors actually arrived, but the
-- existing entry_log policy only let guards and managers read it at all.
create policy "residents read own pass entry log"
  on public.entry_log for select
  using (
    estate_id = private.current_estate_id()
    and private.current_role() = 'resident'
    and pass_id in (select id from public.visitor_passes where resident_id = auth.uid())
  );
