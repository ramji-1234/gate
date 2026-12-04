import { createClient } from "@/lib/supabase/server";
import { harareDayRangeUtc } from "@/lib/time";

export type LogRow = {
  id: string;
  result: "allowed" | "denied";
  reason: string | null;
  time_in: string;
  visitor_name: string | null;
  visitor_phone: string | null;
  vehicle_plate: string | null;
  house: { label: string } | null;
  approved_by: { full_name: string; avatar_url: string | null } | null;
  exit_confirmed_at: string | null;
  pass:
    | {
        code: string;
        visitor_name: string;
        visitor_phone: string | null;
        vehicle_plate: string | null;
        house: { label: string } | null;
        resident: { full_name: string; avatar_url: string | null } | null;
      }
    | null;
  guard: { full_name: string; avatar_url: string | null } | null;
};

export async function fetchLogRows(
  estateId: string,
  from: string,
  to: string,
  q: string,
  result?: "allowed" | "denied",
  exitStatus?: "inside" | "exited",
): Promise<LogRow[]> {
  const supabase = await createClient();
  const { start } = harareDayRangeUtc(from);
  const { end } = harareDayRangeUtc(to);

  let query = supabase
    .from("entry_log")
    .select(
      "id, result, reason, time_in, visitor_name, visitor_phone, vehicle_plate, house:houses(label), approved_by:profiles!entry_log_approved_by_fkey(full_name, avatar_url), exit_confirmed_at, pass:visitor_passes(code, visitor_name, visitor_phone, vehicle_plate, house:houses(label), resident:profiles(full_name, avatar_url)), guard:profiles!entry_log_guard_id_fkey(full_name, avatar_url)",
    )
    .eq("estate_id", estateId)
    .gte("time_in", start)
    .lt("time_in", end)
    .order("time_in", { ascending: false })
    .limit(1000);

  if (result) {
    query = query.eq("result", result);
  }

  // Exit tracking only exists for pass-based visits (manual entries have no
  // exit code mechanism at all), so "still inside" has to exclude them
  // explicitly - otherwise a manual entry from weeks ago would show as
  // permanently "inside" just because it can never record an exit.
  if (exitStatus === "inside") {
    query = query.eq("result", "allowed").is("exit_confirmed_at", null).not("pass_id", "is", null);
  } else if (exitStatus === "exited") {
    query = query.not("exit_confirmed_at", "is", null);
  }

  const { data } = await query;

  const rows = (data ?? []) as unknown as LogRow[];

  const needle = q.trim().toLowerCase();
  if (!needle) return rows;

  return rows.filter(
    (row) =>
      (row.pass?.visitor_name ?? row.visitor_name ?? "").toLowerCase().includes(needle) ||
      (row.pass?.house?.label ?? row.house?.label ?? "").toLowerCase().includes(needle) ||
      (row.pass?.code ?? "").toLowerCase().includes(needle) ||
      row.guard?.full_name.toLowerCase().includes(needle),
  );
}
