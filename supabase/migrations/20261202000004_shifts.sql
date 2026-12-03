-- Tracks guard sign-in/sign-out as a simple proxy for "who is on duty".
-- A guard signing in opens a shift row; signing out (or signing in again
-- without having signed out first) closes it. The manager dashboard shows
-- every shift with no ended_at as "on duty right now".
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  guard_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index shifts_estate_open_idx on public.shifts (estate_id) where ended_at is null;
create index shifts_guard_idx on public.shifts (guard_id);

alter table public.shifts enable row level security;

create policy "guards manage own shifts"
  on public.shifts for all
  using (guard_id = auth.uid() and private.current_role() = 'guard')
  with check (
    guard_id = auth.uid()
    and estate_id = private.current_estate_id()
    and private.current_role() = 'guard'
  );

create policy "managers read estate shifts"
  on public.shifts for select
  using (estate_id = private.current_estate_id() and private.current_role() = 'manager');
