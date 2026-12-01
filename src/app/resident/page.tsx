import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RoleShell } from "@/components/role-shell";
import { computeDisplayStatus, STATUS_LABELS, type DisplayStatus } from "@/lib/pass-status";
import { formatHarareDate, harareToday } from "@/lib/time";
import { cancelPass } from "./actions";

const BADGE_CLASSES: Record<DisplayStatus, string> = {
  active: "bg-success text-white",
  upcoming: "bg-accent text-white",
  used: "bg-navy/10 text-navy/70",
  expired: "bg-navy/10 text-navy/50",
  cancelled: "bg-danger/10 text-danger",
};

const STATUS_PRIORITY: Record<DisplayStatus, number> = {
  active: 0,
  upcoming: 1,
  expired: 2,
  used: 3,
  cancelled: 4,
};

export default async function ResidentHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "resident") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const { data: passes } = await supabase
    .from("visitor_passes")
    .select(
      "id, code, visitor_name, pass_type, status, valid_from, valid_until, arrival_time_start, arrival_time_end",
    )
    .eq("resident_id", profile.id)
    .order("valid_from", { ascending: true });

  const today = harareToday();
  const rows = (passes ?? [])
    .map((pass) => ({ ...pass, display: computeDisplayStatus(pass, today) }))
    .sort((a, b) => STATUS_PRIORITY[a.display] - STATUS_PRIORITY[b.display] || a.valid_from.localeCompare(b.valid_from));

  return (
    <RoleShell badge="Resident" fullName={profile.full_name} estateName={estateName}>
      <Link
        href="/resident/new"
        className="flex h-14 items-center justify-center rounded-xl bg-accent text-lg font-semibold text-white active:bg-accent/80"
      >
        New visitor pass
      </Link>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visitors yet.</p>
          <p className="mt-2 text-sm text-navy/60">
            Create a pass above to get a code you can send on WhatsApp.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((pass) => (
            <li key={pass.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-navy">{pass.visitor_name}</p>
                  <p className="text-sm text-navy/60">
                    {pass.pass_type === "one_visit" ? formatHarareDate(pass.valid_from) : "Recurring"}
                    {" · "}
                    {pass.arrival_time_start.slice(0, 5)}-{pass.arrival_time_end.slice(0, 5)}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-navy">{pass.code}</p>
                </div>
                <span
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${BADGE_CLASSES[pass.display]}`}
                >
                  {STATUS_LABELS[pass.display]}
                </span>
              </div>

              {pass.display === "active" || pass.display === "upcoming" ? (
                <form action={cancelPass.bind(null, pass.id)} className="mt-3">
                  <button type="submit" className="text-sm font-semibold text-danger">
                    Cancel this pass
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </RoleShell>
  );
}
