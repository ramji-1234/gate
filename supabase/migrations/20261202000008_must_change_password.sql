-- Tracks whether someone is still signing in with the temporary password
-- their manager set for them, so we can nudge them to change it. We can't
-- compare passwords directly (they're hashed), so this flag is set when
-- the manager creates the account and cleared the moment they change
-- their own password in Settings.
alter table public.profiles
  add column must_change_password boolean not null default false;
