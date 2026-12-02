import { redirect } from "next/navigation";
import { AlertCircle, Car, ChevronLeft, Home, Phone } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { LinkButton } from "@/components/link-button";
import { createClient } from "@/lib/supabase/server";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareClockTime } from "@/lib/time";

type ShiftLogRow = {
  id: string;
  result: "allowed" | "denied";
  reason: string | null;
  time_in: string;
  visitor_name: string | null;
  visitor_phone: string | null;
  vehicle_plate: string | null;
  house: { label: string } | null;
  pass:
    | { visitor_name: string; visitor_phone: string | null; vehicle_plate: string | null; house: { label: string } | null }
    | null;
};

function reasonLabel(reason: string | null): string {
  if (!reason) return "";
  return REASON_LABELS[reason as GateReason] ?? reason;
}

const SHIFT_LOG_PREVIEW_COUNT = 6;

export default async function ShiftLogPage() {
  const { profile, estateName } = await requireProfile();
  if (profile.role !== "guard") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const { data: shift } = await supabase
    .from("shifts")
    .select("started_at, ended_at")
    .eq("guard_id", profile.id)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let rows: ShiftLogRow[] = [];
  if (shift) {
    let query = supabase
      .from("entry_log")
      .select(
        "id, result, reason, time_in, visitor_name, visitor_phone, vehicle_plate, house:houses(label), pass:visitor_passes(visitor_name, visitor_phone, vehicle_plate, house:houses(label))",
      )
      .eq("estate_id", profile.estate_id)
      .eq("guard_id", profile.id)
      .gte("time_in", shift.started_at)
      .order("time_in", { ascending: false });
    if (shift.ended_at) {
      query = query.lte("time_in", shift.ended_at);
    }
    const { data } = await query;
    rows = (data ?? []) as unknown as ShiftLogRow[];
  }

  return (
    <RoleShell
      badge="Guard"
      fullName={profile.full_name}
      estateName={estateName}
      avatarUrl={profile.avatar_url}
      mustChangePassword={profile.must_change_password}
    >
      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-bold text-navy">My shift log</h1>

        {!shift ? (
          <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
            <p className="text-base font-semibold text-navy">No shift recorded yet.</p>
            <p className="mt-1 text-sm text-navy/60">Your shift starts the moment you sign in.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-navy/60">
              {shift.ended_at
                ? `Last shift: ${formatHarareClockTime(shift.started_at)} to ${formatHarareClockTime(shift.ended_at)}`
                : `Current shift: since ${formatHarareClockTime(shift.started_at)}`}
            </p>

            {rows.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
                <p className="text-base font-semibold text-navy">No codes checked yet this shift.</p>
              </div>
            ) : (
              <>
                {rows.length > SHIFT_LOG_PREVIEW_COUNT ? (
                  <p className="text-xs text-navy/50">
                    Showing the {SHIFT_LOG_PREVIEW_COUNT} most recent of {rows.length}.
                  </p>
                ) : null}
                <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {rows.slice(0, SHIFT_LOG_PREVIEW_COUNT).map((row) => (
                  <li key={row.id} className="rounded-[20px] bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <p className="text-base font-semibold text-navy">
                          {row.pass?.visitor_name ?? row.visitor_name ?? "Unknown code"}
                        </p>
                        {!row.pass && row.visitor_name ? (
                          <p className="text-xs text-navy/50">Manual entry</p>
                        ) : null}
                        <p className="flex items-center gap-1.5 text-sm text-navy/60">
                          <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {row.pass?.house?.label ?? row.house?.label ?? "No house"}
                        </p>
                        {(row.pass?.visitor_phone ?? row.visitor_phone) ? (
                          <p className="flex items-center gap-1.5 text-sm text-navy/60">
                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {row.pass?.visitor_phone ?? row.visitor_phone}
                          </p>
                        ) : null}
                        {(row.pass?.vehicle_plate ?? row.vehicle_plate) ? (
                          <p className="flex items-center gap-1.5 text-sm text-navy/60">
                            <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {row.pass?.vehicle_plate ?? row.vehicle_plate}
                          </p>
                        ) : null}
                        <p className="text-xs font-medium text-navy/50">{formatHarareClockTime(row.time_in)}</p>
                        {row.result === "denied" ? (
                          <p className="flex items-center gap-1.5 text-xs text-danger">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {reasonLabel(row.reason)}
                          </p>
                        ) : null}
                      </div>
                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          row.result === "allowed" ? "bg-success text-white" : "bg-danger/10 text-danger"
                        }`}
                      >
                        {row.result === "allowed" ? "Allowed" : "Denied"}
                      </span>
                    </div>
                  </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}

        <LinkButton
          href="/guard"
          variant="ghost"
          size="sm"
          fullWidth={false}
          icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
        >
          Back to gate
        </LinkButton>
      </div>
    </RoleShell>
  );
}
