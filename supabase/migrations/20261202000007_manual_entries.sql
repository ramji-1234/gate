-- Lets a guard log an entry that was approved by phone, when no pass/code
-- exists yet. These rows have no pass_id, so we store what we'd otherwise
-- have gotten from the pass: the visitor's name, their vehicle plate, which
-- house it was for, and which resident approved it.
alter table public.entry_log
  add column visitor_name text,
  add column vehicle_plate text,
  add column house_id uuid references public.houses (id) on delete set null,
  add column approved_by uuid references public.profiles (id) on delete set null;
