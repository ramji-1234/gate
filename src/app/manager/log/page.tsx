import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { ManagerNav } from "../manager-nav";
import { fetchLogRows } from "./query";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { harareToday } from "@/lib/time";

function daysAgoIso(days: number): string {
  const d = new Date(`${harareToday()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function reasonLabel(reason: string | null): string {
  if (!reason) return "";
  return REASON_LABELS[reason as GateReason] ?? reason;
}

const inputClass = "h-12 rounded-xl border border-navy/15 bg-white px-3 text-base text-navy";

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; q?: string }>;
}) {
  const { profile, estateName } = await requireProfile();
  if (profile.role !== "manager") {
    redirect(`/${profile.role}`);
  }

  const params = await searchParams;
  const from = params.from || daysAgoIso(30);
  const to = params.to || harareToday();
  const q = params.q || "";

  const rows = await fetchLogRows(profile.estate_id, from, to, q);

  const exportHref = `/manager/log/export?from=${from}&to=${to}&q=${encodeURIComponent(q)}`;

  return (
    <RoleShell badge="Manager" fullName={profile.full_name} estateName={estateName}>
      <ManagerNav />

      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-semibold text-navy">From</span>
            <input type="date" name="from" defaultValue={from} className={inputClass} />
          </label>
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-semibold text-navy">To</span>
            <input type="date" name="to" defaultValue={to} className={inputClass} />
          </label>
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Search (name, house, code or guard)</span>
          <input type="text" name="q" defaultValue={q} className={inputClass} />
        </label>
        <div className="flex gap-3">
          <button type="submit" className="h-12 flex-1 rounded-xl bg-accent text-base font-semibold text-white">
            Filter
          </button>
          <a
            href={exportHref}
            className="flex h-12 flex-1 items-center justify-center rounded-xl border border-navy/20 text-base font-semibold text-navy"
          >
            Download CSV
          </a>
        </div>
      </form>

      <p className="text-sm text-navy/60">{rows.length} result{rows.length === 1 ? "" : "s"}</p>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visits match this search.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-navy">{row.pass?.visitor_name ?? "Unknown code"}</p>
                  <p className="text-sm text-navy/60">
                    {row.pass?.house?.label ?? "No house"}
                    {row.pass?.vehicle_plate ? ` · ${row.pass.vehicle_plate}` : ""}
                    {row.pass?.code ? ` · Code ${row.pass.code}` : ""}
                  </p>
                  <p className="text-xs text-navy/50">
                    Guard: {row.guard?.full_name ?? "Unknown"} ·{" "}
                    {new Date(row.time_in).toLocaleString("en-GB", {
                      timeZone: "Africa/Harare",
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {row.result === "denied" ? (
                    <p className="text-xs text-danger">{reasonLabel(row.reason)}</p>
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
      )}
    </RoleShell>
  );
}
