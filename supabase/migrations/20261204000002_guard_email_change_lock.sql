-- Backs updateGuard's per-guard serialization: a short-lived lock so two
-- overlapping edits to the same guard's email can no longer interleave their
-- Auth updates (CodeRabbit finding on PR #13 - the earlier compare-and-swap
-- only guarded the profiles write, not the separate Auth call that follows
-- it, so two individually-valid edits could still each call Auth and finish
-- in a different order than their profile writes landed in).
alter table public.profiles
  add column email_change_locked_at timestamptz,
  add column email_sync_broken boolean not null default false;

comment on column public.profiles.email_change_locked_at is
  'Set while updateGuard is mid-flight for this guard; cleared on success or fully-compensated failure. Treated as stale (reclaimable) after a short timeout so a crashed request cannot lock the guard out forever.';
comment on column public.profiles.email_sync_broken is
  'Set when updateGuard could not reconcile Auth and profiles after a failure (e.g. the admin client could not be created or reached, and reverting the profiles write also failed). Left set until someone fixes it directly - blocks further guard-email edits so a later, unrelated save cannot silently paper over the mismatch.';
