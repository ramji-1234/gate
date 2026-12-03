import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RoleShell } from "@/components/role-shell";
import { LinkButton } from "@/components/link-button";
import { computeDisplayStatus } from "@/lib/pass-status";
import { harareDayRangeUtc, harareToday } from "@/lib/time";
import { ResidentPassList, type LastArrival } from "./pass-list";
import { GateApprovalList } from "./gate-approval-list";

export default async function ResidentHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "resident") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const { data: passes } = await supabase
    .from("visitor_passes")
    .select(
      "id, code, visitor_name, visitor_phone, vehicle_plate, pass_type, status, valid_from, valid_until, arrival_time_start, arrival_time_end, pass_kind, linked_pass_id",
    )
    .eq("resident_id", profile.id)
    .order("valid_from", { ascending: true });

  const today = harareToday();
  const rows = (passes ?? []).map((pass) => ({ ...pass, display: computeDisplayStatus(pass, today) }));
  const visitorNameByPassId: Record<string, string> = Object.fromEntries(
    rows.map((r) => [r.id, r.visitor_name]),
  );

  const passIds = rows.map((r) => r.id);
  const lastArrivalByPass: Record<string, LastArrival> = {};
  if (passIds.length > 0) {
    const { data: arrivals, error: arrivalsError } = await supabase
      .from("entry_log")
      .select("id, pass_id, time_in, exit_code, exit_confirmed_at")
      .in("pass_id", passIds)
      .eq("result", "allowed")
      .order("time_in", { ascending: false });

    if (arrivalsError) {
      console.error("Failed to load arrival history for resident passes", arrivalsError);
    }

    for (const row of arrivals ?? []) {
      if (row.pass_id && !lastArrivalByPass[row.pass_id]) {
        lastArrivalByPass[row.pass_id] = {
          id: row.id,
          timeIn: row.time_in,
          exitCode: row.exit_code,
          exitConfirmedAt: row.exit_confirmed_at,
        };
      }
    }
  }

  // Visits the resident approved by phone rather than with a code - these
  // have no pass of their own, so they're fetched and shown separately.
  // Only today's: a resident doesn't need to see these piling up forever.
  const { start: todayStart, end: todayEnd } = harareDayRangeUtc(today);
  const { data: approvals } = await supabase
    .from("entry_log")
    .select(
      "id, visitor_name, result, reason, time_in, guard:profiles!entry_log_guard_id_fkey(full_name, avatar_url)",
    )
    .eq("approved_by", profile.id)
    .is("pass_id", null)
    .gte("time_in", todayStart)
    .lt("time_in", todayEnd)
    .order("time_in", { ascending: false })
    .limit(6);

  const approvalRows = (approvals ?? []) as unknown as {
    id: string;
    visitor_name: string;
    result: "allowed" | "denied";
    reason: string | null;
    time_in: string;
    guard: { full_name: string; avatar_url: string | null } | null;
  }[];

  return (
    <RoleShell
      badge="Resident"
      fullName={profile.full_name}
      estateName={estateName}
      avatarUrl={profile.avatar_url}
      mustChangePassword={profile.must_change_password}
    >
      <LinkButton href="/resident/new" icon={<Plus className="h-5 w-5" aria-hidden="true" />} size="lg">
        New visitor pass
      </LinkButton>

      <GateApprovalList approvals={approvalRows} />

      <ResidentPassList
        rows={rows}
        lastArrivalByPass={lastArrivalByPass}
        estateName={estateName}
        visitorNameByPassId={visitorNameByPassId}
      />
    </RoleShell>
  );
}
