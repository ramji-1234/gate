import { redirect } from "next/navigation";
import { Car, CheckCircle2, Home, ShieldCheck, XCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { createClient } from "@/lib/supabase/server";
import { formatHarareClockTime, harareDayRangeUtc, harareToday } from "@/lib/time";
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
        <div className="flex flex-col items-center gap-1 rounded-[20px] bg-white p-4 text-center shadow-sm">
          <CheckCircle2 className="h-6 w-6 text-success" aria-hidden="true" />
          <p className="text-3xl font-bold text-success">{allowedCount}</p>
          <p className="text-sm text-navy/60">Let in today</p>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-[20px] bg-white p-4 text-center shadow-sm">
          <XCircle className="h-6 w-6 text-danger" aria-hidden="true" />
          <p className="text-3xl font-bold text-danger">{deniedCount}</p>
          <p className="text-sm text-navy/60">Denied today</p>
        </div>
      </div>

      <h2 className="text-lg font-bold text-navy">Today&apos;s visits</h2>

      {visits.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visits yet today.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visits.map((visit) => (
            <li key={visit.id} className="rounded-[20px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold text-navy">{visit.pass?.visitor_name ?? "Unknown code"}</p>
                  <p className="flex items-center gap-1.5 text-sm text-navy/60">
                    <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {visit.pass?.house?.label ?? "No house"}
                  </p>
                  {visit.pass?.vehicle_plate ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {visit.pass.vehicle_plate}
                    </p>
                  ) : null}
                  <p className="flex items-center gap-1.5 text-xs font-medium text-navy/50">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {visit.guard?.full_name ?? "Unknown guard"} · {formatHarareClockTime(visit.time_in)}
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
