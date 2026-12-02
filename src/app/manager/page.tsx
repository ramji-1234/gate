import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { createClient } from "@/lib/supabase/server";
import { harareDayRangeUtc, harareToday } from "@/lib/time";
import { ManagerNav } from "./manager-nav";

type VisitRow = {
  id: string;
  result: "allowed" | "denied";
  reason: string | null;
  time_in: string;
  pass: { visitor_name: string; vehicle_plate: string | null; house: { label: string } | null } | null;
  guard: { full_name: string } | null;
};

export default async function ManagerHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "manager") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const { start, end } = harareDayRangeUtc(harareToday());

  const { data } = await supabase
    .from("entry_log")
    .select(
      "id, result, reason, time_in, pass:visitor_passes(visitor_name, vehicle_plate, house:houses(label)), guard:profiles(full_name)",
    )
    .eq("estate_id", profile.estate_id)
    .gte("time_in", start)
    .lt("time_in", end)
    .order("time_in", { ascending: false });

  const visits = (data ?? []) as unknown as VisitRow[];
  const allowedCount = visits.filter((v) => v.result === "allowed").length;
  const deniedCount = visits.filter((v) => v.result === "denied").length;

  return (
    <RoleShell badge="Manager" fullName={profile.full_name} estateName={estateName}>
      <ManagerNav />

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-3xl font-bold text-success">{allowedCount}</p>
          <p className="text-sm text-navy/60">Let in today</p>
        </div>
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-3xl font-bold text-danger">{deniedCount}</p>
          <p className="text-sm text-navy/60">Denied today</p>
        </div>
      </div>

      <h2 className="text-lg font-bold text-navy">Today&apos;s visits</h2>

      {visits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visits yet today.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visits.map((visit) => (
            <li key={visit.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-navy">{visit.pass?.visitor_name ?? "Unknown code"}</p>
                  <p className="text-sm text-navy/60">
                    {visit.pass?.house?.label ?? "No house"}
                    {visit.pass?.vehicle_plate ? ` · ${visit.pass.vehicle_plate}` : ""}
                  </p>
                  <p className="text-xs text-navy/50">
                    Guard: {visit.guard?.full_name ?? "Unknown"} ·{" "}
                    {new Date(visit.time_in).toLocaleTimeString("en-GB", {
                      timeZone: "Africa/Harare",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <span
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                    visit.result === "allowed" ? "bg-success text-white" : "bg-danger/10 text-danger"
                  }`}
                >
                  {visit.result === "allowed" ? "Allowed" : "Denied"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </RoleShell>
  );
}
