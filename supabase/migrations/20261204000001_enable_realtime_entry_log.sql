-- Lets clients subscribe to entry_log inserts/updates via Supabase Realtime
-- (e.g. the manager log page and a guard's shift log, so new or updated
-- entries appear live). Realtime still enforces entry_log's existing RLS
-- select policy per subscriber, so this only widens delivery, not access.
alter publication supabase_realtime add table public.entry_log;
