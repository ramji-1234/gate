-- Lets a resident save a visitor's details once and reuse them next time,
-- instead of retyping a regular visitor's name, phone and plate every
-- time they create a new pass.
create table public.saved_visitors (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  resident_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null,
  phone text,
  vehicle_plate text,
  created_at timestamptz not null default now(),
  unique (resident_id, full_name)
);

create index saved_visitors_resident_idx on public.saved_visitors (resident_id);

alter table public.saved_visitors enable row level security;

create policy "residents manage own saved visitors"
  on public.saved_visitors for all
  using (resident_id = auth.uid() and private.current_role() = 'resident')
  with check (
    resident_id = auth.uid()
    and estate_id = private.current_estate_id()
    and private.current_role() = 'resident'
  );
