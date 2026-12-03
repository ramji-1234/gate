-- Row Level Security: every table is locked down by default, then we open
-- narrow holes so a logged-in person can only ever see or change rows that
-- belong to their own estate.

-- Helper functions. SECURITY DEFINER means they run with the function
-- owner's rights, so they can read public.profiles even while RLS on
-- profiles is itself being evaluated (this avoids infinite recursion).
create or replace function public.current_estate_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select estate_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_role()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

alter table public.estates enable row level security;
alter table public.houses enable row level security;
alter table public.profiles enable row level security;
alter table public.visitor_passes enable row level security;
alter table public.entry_log enable row level security;
alter table public.blocked_list enable row level security;
alter table public.code_check_attempts enable row level security;

-- estates: everyone can read the name of their own estate. No client writes.
create policy "read own estate"
  on public.estates for select
  using (id = public.current_estate_id());

-- houses: everyone in the estate can see the house list.
-- Only managers can add, rename, or remove houses.
create policy "read own estate houses"
  on public.houses for select
  using (estate_id = public.current_estate_id());

create policy "managers manage houses"
  on public.houses for all
  using (estate_id = public.current_estate_id() and public.current_role() = 'manager')
  with check (estate_id = public.current_estate_id() and public.current_role() = 'manager');

-- profiles: everyone in the estate can see everyone else in the estate
-- (needed so a guard can show a resident's name, a manager can list people).
-- A person can update their own name and phone number.
create policy "read own estate profiles"
  on public.profiles for select
  using (estate_id = public.current_estate_id());

create policy "update own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- visitor_passes: guards and managers can see every pass in their estate
-- (they need this to check codes and view logs). A resident can only see
-- and create their own passes, and can only cancel (never re-activate) one.
create policy "read passes in estate"
  on public.visitor_passes for select
  using (
    estate_id = public.current_estate_id()
    and (public.current_role() in ('guard', 'manager') or resident_id = auth.uid())
  );

create policy "residents create own passes"
  on public.visitor_passes for insert
  with check (
    estate_id = public.current_estate_id()
    and public.current_role() = 'resident'
    and resident_id = auth.uid()
  );

create policy "residents cancel own passes"
  on public.visitor_passes for update
  using (resident_id = auth.uid() and public.current_role() = 'resident')
  with check (resident_id = auth.uid() and status = 'cancelled');

create policy "guards and managers update passes in estate"
  on public.visitor_passes for update
  using (estate_id = public.current_estate_id() and public.current_role() in ('guard', 'manager'))
  with check (estate_id = public.current_estate_id());

-- entry_log: only guards and managers can see or add entries, and only for
-- their own estate.
create policy "guards and managers read entry log"
  on public.entry_log for select
  using (estate_id = public.current_estate_id() and public.current_role() in ('guard', 'manager'));

create policy "guards and managers write entry log"
  on public.entry_log for insert
  with check (estate_id = public.current_estate_id() and public.current_role() in ('guard', 'manager'));

-- blocked_list: everyone in the estate can read it (so a gate check can be
-- explained), only managers can add or remove entries.
create policy "read blocked list"
  on public.blocked_list for select
  using (estate_id = public.current_estate_id());

create policy "managers manage blocked list"
  on public.blocked_list for all
  using (estate_id = public.current_estate_id() and public.current_role() = 'manager')
  with check (estate_id = public.current_estate_id() and public.current_role() = 'manager');

-- code_check_attempts: a guard can log their own attempts; managers can
-- review attempts for their estate.
create policy "guards log own attempts"
  on public.code_check_attempts for insert
  with check (
    estate_id = public.current_estate_id()
    and public.current_role() = 'guard'
    and guard_id = auth.uid()
  );

create policy "guards read own attempts"
  on public.code_check_attempts for select
  using (guard_id = auth.uid());

create policy "managers read estate attempts"
  on public.code_check_attempts for select
  using (estate_id = public.current_estate_id() and public.current_role() = 'manager');
