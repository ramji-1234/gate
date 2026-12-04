import {
  AlertCircle,
  Car,
  CheckCircle2,
  ChevronDown,
  Download,
  Hash,
  Home,
  LogOut,
  Phone,
  Search,
  ShieldCheck,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { Button } from "@/components/button";
import { LinkButton } from "@/components/link-button";
import { DateField } from "@/components/date-field";
import { Avatar } from "@/components/avatar";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { fetchLogRows } from "./query";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareDateTime, harareDaysAgo, harareToday } from "@/lib/time";

function reasonLabel(reason: string | null): string {
  if (!reason) return "";
  return REASON_LABELS[reason as GateReason] ?? reason;
}

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; q?: string; result?: string; exit?: string }>;
}) {
  const { profile } = await requireProfile();

  const params = await searchParams;
  const from = params.from || harareDaysAgo(30);
  const to = params.to || harareToday();
  const q = params.q || "";
  const result = params.result === "allowed" || params.result === "denied" ? params.result : undefined;
  const exitStatus = params.exit === "inside" || params.exit === "exited" ? params.exit : undefined;

  const rows = await fetchLogRows(profile.estate_id, from, to, q, result, exitStatus);

  const resultQuery = result ? `&result=${result}` : "";
  const exitQuery = exitStatus ? `&exit=${exitStatus}` : "";
  const exportHref = `/manager/log/export?from=${from}&to=${to}&q=${encodeURIComponent(q)}${resultQuery}${exitQuery}`;

  return (
    <>
      <RealtimeRefresh table="entry_log" filter={`estate_id=eq.${profile.estate_id}`} />

      <form className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap">
          <label className="flex flex-col gap-1 lg:w-44 lg:shrink-0">
            <span className="text-sm font-semibold text-navy">From</span>
            <DateField name="from" defaultValue={from} />
          </label>
          <label className="flex flex-col gap-1 lg:w-44 lg:shrink-0">
            <span className="text-sm font-semibold text-navy">To</span>
            <DateField name="to" defaultValue={to} />
          </label>
          <label className="flex flex-1 flex-col gap-1 lg:min-w-[220px]">
            <span className="text-sm font-semibold text-navy">Search (name, house, code or guard)</span>
            <input type="text" name="q" defaultValue={q} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 lg:w-40 lg:shrink-0">
            <span className="text-sm font-semibold text-navy">Result</span>
            <div className="relative">
              <select
                name="result"
                defaultValue={result ?? ""}
                className={`${inputClass} w-full appearance-none pr-11`}
              >
                <option value="">All</option>
                <option value="allowed">Let in</option>
                <option value="denied">Denied</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                aria-hidden="true"
              />
            </div>
          </label>
          <label className="flex flex-col gap-1 lg:w-40 lg:shrink-0">
            <span className="text-sm font-semibold text-navy">Visitor status</span>
            <div className="relative">
              <select
                name="exit"
                defaultValue={exitStatus ?? ""}
                className={`${inputClass} w-full appearance-none pr-11`}
              >
                <option value="">All</option>
                <option value="inside">Still inside</option>
                <option value="exited">Departed</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                aria-hidden="true"
              />
            </div>
          </label>
        </div>
        <div className="flex gap-3">
          <Button type="submit" icon={<Search className="h-5 w-5" aria-hidden="true" />}>
            Filter
          </Button>
          <LinkButton href={exportHref} variant="outline" icon={<Download className="h-5 w-5" aria-hidden="true" />}>
            Download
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
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {rows.map((row) => (
            <li key={row.id} className="rounded-[20px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold text-navy">
                    Guest: {row.pass?.visitor_name ?? row.visitor_name ?? "Unknown code"}
                  </p>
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
                  {row.pass?.code ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {row.pass.code}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-1.5 text-xs font-medium text-navy/50">
                    <Avatar
                      src={row.guard?.avatar_url}
                      size={16}
                      fallback={<ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    />
                    <span>
                      {row.guard?.full_name ?? "Unknown guard"} · {formatHarareDateTime(row.time_in)}
                    </span>
                  </div>
                  {row.result === "denied" ? (
                    <p className="flex items-center gap-1.5 text-xs text-danger">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {reasonLabel(row.reason)}
                    </p>
                  ) : null}
                  {row.result === "allowed" && row.pass ? (
                    row.exit_confirmed_at ? (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-navy/50">
                        <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Departed {formatHarareDateTime(row.exit_confirmed_at)}
                      </p>
                    ) : (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-success">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Still inside
                      </p>
                    )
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
    </>
  );
}
