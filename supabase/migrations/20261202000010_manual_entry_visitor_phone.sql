-- Manual entries (logged after a resident approves a visitor by phone,
-- with no pass on file) can now also record the visitor's own phone
-- number, alongside the name and vehicle plate already captured.
alter table public.entry_log
  add column visitor_phone text;
