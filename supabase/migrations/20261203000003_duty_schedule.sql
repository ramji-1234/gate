-- Planned guard duty roster: the manager assigns a guard to a Day or
-- Night shift on a specific date ahead of time, so there's a record of
-- who is meant to be on duty and when. This is separate from `shifts`,
-- which tracks actual sign-in/sign-out - a duty_schedule row is the plan,
-- a shifts row is what really happened. Cancelling an assignment (e.g. a
-- guard can't make it) keeps the row with status='cancelled' instead of
-- deleting it, so there's still a record of what was originally planned
-- and, optionally, a note on why it changed.
create table public.duty_schedule (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  guard_id uuid not null references public.profiles (id) on delete cascade,
  duty_date date not null,
  shift text not null check (shift in ('day', 'night')),
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- A guard can only have one *active* assignment per date+shift. Cancelling
-- one frees that slot up again, since this partial index only covers
-- 'scheduled' rows - it's what lets the manager re-add a replacement
-- without first having to delete the cancelled row.
create unique index duty_schedule_guard_date_shift_active_idx
  on public.duty_schedule (guard_id, duty_date, shift)
  where status = 'scheduled';

create index duty_schedule_estate_date_idx on public.duty_schedule (estate_id, duty_date);
create index duty_schedule_guard_idx on public.duty_schedule (guard_id);

alter table public.duty_schedule enable row level security;

create policy "managers manage estate duty schedule"
  on public.duty_schedule for all
  using (estate_id = private.current_estate_id() and private.current_role() = 'manager')
  with check (estate_id = private.current_estate_id() and private.current_role() = 'manager');

-- Guards only ever need to see their own upcoming shifts, never a
-- co-worker's - same scope as the "guards manage own shifts" policy on
-- the actual shifts table.
create policy "guards read own duty schedule"
  on public.duty_schedule for select
  using (guard_id = auth.uid() and private.current_role() = 'guard');
