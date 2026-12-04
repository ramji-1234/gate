import { redirect } from "next/navigation";
import { AlertCircle, Car, ChevronLeft, Home, Phone } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { LinkButton } from "@/components/link-button";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { createClient } from "@/lib/supabase/server";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareClockTime, harareDayRangeUtc, harareToday } from "@/lib/time";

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

  // A guard's shift log covers today's Harare calendar day, however many
  // times they've signed in and out since midnight - not just their most
  // recent sign-in, which would otherwise hide earlier logs from the same
  // day. It resets automatically the moment a new day starts.
  const { start: dayStart, end: dayEnd } = harareDayRangeUtc(harareToday());

  // A shift that started yesterday and is still open (or ended after
  // midnight) overlaps today even though started_at is before dayStart -
  // filtering on started_at alone would drop it and show "no shift
  // recorded" for a guard who's actually on duty right now. The ended_at
  // bound is a strict "gt" (not "gte"): a shift that ended exactly at the
  // day boundary belongs entirely to yesterday and doesn't overlap today's
  // half-open [dayStart, dayEnd) range at all.
  const { data: todayShifts } = await supabase
    .from("shifts")
    .select("started_at, ended_at")
    .eq("guard_id", profile.id)
    .lt("started_at", dayEnd)
    .or(`ended_at.is.null,ended_at.gt.${dayStart}`)
    .order("started_at", { ascending: true });

  const shifts = todayShifts ?? [];
  const rawFirstShiftStart = shifts[0]?.started_at ?? null;
  // If that shift actually started before today (it spans midnight),
  // showing its real clock-in time as "today"'s would read as if it
  // started today when it didn't - clamp the displayed start to the day
  // boundary instead.
  const firstShiftStart = rawFirstShiftStart && rawFirstShiftStart < dayStart ? dayStart : rawFirstShiftStart;
  const lastShift = shifts[shifts.length - 1] ?? null;
  const isOnDuty = lastShift ? lastShift.ended_at === null : false;

  let rows: ShiftLogRow[] = [];
  if (firstShiftStart) {
    const { data } = await supabase
      .from("entry_log")
      .select(
        "id, result, reason, time_in, visitor_name, visitor_phone, vehicle_plate, house:houses(label), pass:visitor_passes(visitor_name, visitor_phone, vehicle_plate, house:houses(label))",
      )
      .eq("estate_id", profile.estate_id)
      .eq("guard_id", profile.id)
      .gte("time_in", dayStart)
      .lt("time_in", dayEnd)
      .order("time_in", { ascending: false });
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
      <RealtimeRefresh table="entry_log" filter={`guard_id=eq.${profile.id}`} />

      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-bold text-navy">My shift log</h1>

        {!firstShiftStart ? (
          <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
            <p className="text-base font-semibold text-navy">No shift recorded yet today.</p>
            <p className="mt-1 text-sm text-navy/60">Your shift starts the moment you sign in.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-navy/60">
              {isOnDuty
                ? `On duty today since ${formatHarareClockTime(firstShiftStart)}`
                : `Today's shift: ${formatHarareClockTime(firstShiftStart)} to ${formatHarareClockTime(lastShift!.ended_at!)}`}
            </p>

            {rows.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
                <p className="text-base font-semibold text-navy">No codes checked yet today.</p>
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
