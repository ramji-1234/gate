-- entry_log.guard_id was declared not null but its foreign key is "on
-- delete set null" - removing any guard who has ever checked a code or
-- logged a manual entry violated the not-null constraint and made
-- "Remove guard" fail permanently for that guard. The column was always
-- meant to survive the guard's account being deleted (that's what "set
-- null" is for), so it needs to actually allow null.
alter table public.entry_log alter column guard_id drop not null;
