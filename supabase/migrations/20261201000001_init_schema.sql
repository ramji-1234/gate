-- GuardU v1 core schema
-- Estates, houses, profiles (people with a role), visitor passes, entry log,
-- blocked visitors, and a small table used to rate limit code checks at the gate.

create table public.estates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.houses (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  label text not null,
  created_at timestamptz not null default now(),
  unique (estate_id, label)
);

-- One row per logged-in person. The id matches the matching auth.users row.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  estate_id uuid not null references public.estates (id) on delete cascade,
  house_id uuid references public.houses (id) on delete set null,
  role text not null check (role in ('resident', 'guard', 'manager')),
  full_name text not null,
  phone text,
  created_at timestamptz not null default now(),
  constraint resident_has_house check (role <> 'resident' or house_id is not null)
);

create index profiles_estate_role_idx on public.profiles (estate_id, role);

create table public.visitor_passes (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  house_id uuid not null references public.houses (id) on delete cascade,
  resident_id uuid not null references public.profiles (id) on delete cascade,
  code text not null check (code ~ '^[0-9]{6}$'),
  visitor_name text not null,
  visitor_phone text,
  vehicle_plate text,
  pass_type text not null check (pass_type in ('one_visit', 'recurring')),
  valid_from date not null,
  valid_until date not null,
  arrival_time_start time not null,
  arrival_time_end time not null,
  -- Days this pass is allowed on, using Postgres isodow numbering: 1 = Monday .. 7 = Sunday.
  -- Required for recurring passes, must be null for one-visit passes.
  recurring_days smallint[],
  status text not null default 'active' check (status in ('active', 'used', 'expired', 'cancelled')),
  created_at timestamptz not null default now(),
  constraint valid_date_range check (valid_from <= valid_until),
  constraint valid_time_window check (arrival_time_start < arrival_time_end),
  constraint recurring_days_match_type check (
    (pass_type = 'one_visit' and recurring_days is null)
    or
    (pass_type = 'recurring' and recurring_days is not null and array_length(recurring_days, 1) > 0)
  )
);

-- A code only has to be unique among the estate's currently active passes,
-- so a code can be reused once its old pass is used, expired or cancelled.
create unique index visitor_passes_active_code_per_estate
  on public.visitor_passes (estate_id, code)
  where status = 'active';

create index visitor_passes_estate_status_idx on public.visitor_passes (estate_id, status);
create index visitor_passes_resident_idx on public.visitor_passes (resident_id);

create table public.entry_log (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  pass_id uuid references public.visitor_passes (id) on delete set null,
  guard_id uuid not null references public.profiles (id) on delete set null,
  time_in timestamptz not null default now(),
  result text not null check (result in ('allowed', 'denied')),
  reason text,
  created_at timestamptz not null default now()
);

create index entry_log_estate_time_idx on public.entry_log (estate_id, time_in desc);

-- Visitors the manager has blocked by name, phone, or vehicle plate.
create table public.blocked_list (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  visitor_name text,
  visitor_phone text,
  vehicle_plate text,
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint blocked_needs_identifier check (
    visitor_name is not null or visitor_phone is not null or vehicle_plate is not null
  )
);

create index blocked_list_estate_idx on public.blocked_list (estate_id);

-- Used to rate limit a guard's wrong code attempts (max 10 per minute, enforced in app/RPC logic).
create table public.code_check_attempts (
  id bigint generated always as identity primary key,
  estate_id uuid not null references public.estates (id) on delete cascade,
  guard_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index code_check_attempts_guard_time_idx on public.code_check_attempts (guard_id, created_at desc);
