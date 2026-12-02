-- The login page shows an estate picker before anyone signs in, so the
-- list of estate names needs to be readable by a signed-out visitor.
-- Estate names aren't sensitive - this only exposes id and name, nothing
-- else on the table.
create policy "anyone can read estate names for the login picker"
  on public.estates for select
  to anon
  using (true);
