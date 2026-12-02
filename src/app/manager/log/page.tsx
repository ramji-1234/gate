import { redirect } from "next/navigation";
import { AlertCircle, Car, Download, Hash, Home, Search, ShieldCheck } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { Button } from "@/components/button";
import { LinkButton } from "@/components/link-button";
import { ManagerNav } from "../manager-nav";
import { fetchLogRows } from "./query";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareDateTime, harareToday } from "@/lib/time";

function daysAgoIso(days: number): string {
  const d = new Date(`${harareToday()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function reasonLabel(reason: string | null): string {
  if (!reason) return "";
  return REASON_LABELS[reason as GateReason] ?? reason;
}

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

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

      <form className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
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
          <Button type="submit" icon={<Search className="h-5 w-5" aria-hidden="true" />}>
            Filter
          </Button>
          <LinkButton href={exportHref} variant="outline" icon={<Download className="h-5 w-5" aria-hidden="true" />}>
            Download CSV
          </LinkButton>
        </div>
      </form>

      <p className="text-sm text-navy/60">
        {rows.length} result{rows.length === 1 ? "" : "s"}
      </p>

      {rows.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visits match this search.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-[20px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold text-navy">{row.pass?.visitor_name ?? "Unknown code"}</p>
                  <p className="flex items-center gap-1.5 text-sm text-navy/60">
                    <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {row.pass?.house?.label ?? "No house"}
                  </p>
                  {row.pass?.vehicle_plate ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {row.pass.vehicle_plate}
                    </p>
                  ) : null}
                  {row.pass?.code ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {row.pass.code}
                    </p>
                  ) : null}
                  <p className="flex items-center gap-1.5 text-xs font-medium text-navy/50">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {row.guard?.full_name ?? "Unknown"} · {formatHarareDateTime(row.time_in)}
                  </p>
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
      )}
    </RoleShell>
  );
}
