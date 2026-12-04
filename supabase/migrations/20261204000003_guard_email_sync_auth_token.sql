-- Closes a gap CodeRabbit kept open on PR #13: tryReconcileBrokenGuard's
-- self-heal trusted ANY moment where Auth's email already matched profiles,
-- even if that match was pure coincidence (e.g. Auth was already at the
-- target value from an unrelated, earlier history) rather than proof that
-- THIS row's own pending Auth call had actually landed. A coincidence like
-- that clears the broken flag too early, and the real pending call can then
-- land afterward and clobber whatever a newer edit has since written.
--
-- email_sync_auth_token records the lock token that was active at the exact
-- moment this row was last written with email_sync_broken=true - the same
-- token that write's own Auth call (if it gets that far) is stamped with in
-- Auth's app_metadata. flagBroken() deliberately does not touch this column
-- when it claims a fresh email_change_locked_at, so this keeps pointing at
-- the original attempt's token even after that. Reconciliation then trusts
-- an email match only when Auth's own stamped token still equals this value
-- - proof the match came from this row's own attempt landing, not from
-- something else coincidentally already sitting on the same email.
alter table public.profiles
  add column email_sync_auth_token text;

comment on column public.profiles.email_sync_auth_token is
  'The lock token in effect when this row was last marked email_sync_broken=true. Mirrored into the Auth call''s app_metadata.email_sync_token for that same attempt, so reconciliation can tell a genuine completion of this attempt apart from Auth coincidentally already matching for an unrelated reason. Cleared alongside email_sync_broken/email_change_locked_at on any clean release or reconciliation.';
