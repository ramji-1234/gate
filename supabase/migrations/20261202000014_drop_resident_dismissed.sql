-- Superseded: swiping "Approved at the gate" now reveals the section
-- instead of dismissing one entry at a time, so the per-entry dismissal
-- flag and its policy are no longer needed.
drop policy if exists "residents dismiss their own approved manual entries" on public.entry_log;
alter table public.entry_log drop column if exists resident_dismissed;
