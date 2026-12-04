"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Mounted inside a Server Component page that reads from `table`, so the
// page refetches and re-renders the moment a matching row is inserted or
// updated - without the viewer needing to reload manually. Renders nothing
// itself. `filter` narrows which rows' changes trigger a refresh, using
// Supabase Realtime's "column=eq.value" syntax (one column only); rows this
// viewer isn't allowed to read are already excluded by the table's own RLS
// policy regardless of this filter.
export function RealtimeRefresh({ table, filter }: { table: string; filter: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let cancelled = false;

    // Coalesce a burst of changes (e.g. several entries logged back to back)
    // into a single refresh instead of one request per row.
    const scheduleRefresh = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => router.refresh(), 300);
    };

    // realtime-js only pushes a fresh access token to an already-joined
    // channel on the next heartbeat (~25s) - subscribing before the session
    // restored from cookies has reached it leaves this channel's first
    // join unauthenticated, so entry_log's RLS policy silently drops every
    // event until that heartbeat fires. Awaiting setAuth() first makes sure
    // the join itself carries the signed-in user's token.
    supabase.realtime.setAuth().then(() => {
      if (cancelled) return;
      channel = supabase
        .channel(`${table}-${filter}-changes`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table, filter }, scheduleRefresh)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table, filter }, scheduleRefresh)
        .subscribe((status) => {
          // A row changed between the server's query and this subscription
          // reaching the server (or during a dropped connection) produces no
          // row event to react to, so the page would otherwise stay stale
          // until a manual reload. Catching up here on every (re)join, not
          // just the first one, covers both that gap and a later reconnect.
          if (status === "SUBSCRIBED") scheduleRefresh();
        });
    });

    return () => {
      cancelled = true;
      clearTimeout(debounce);
      if (channel) supabase.removeChannel(channel);
    };
  }, [table, filter, router]);

  return null;
}
