import { redirect } from "next/navigation";
import { CalendarClock, Car, CheckCircle2, Clock, History, Plus, XCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RoleShell } from "@/components/role-shell";
import { LinkButton } from "@/components/link-button";
import { PassCodeChip } from "@/components/pass-code-chip";
import { SubmitTextButton } from "@/components/submit-text-button";
import { computeDisplayStatus, STATUS_LABELS, type DisplayStatus } from "@/lib/pass-status";
import { formatHarareDateShort, formatHarareDateTime, formatTime12h, harareToday } from "@/lib/time";
import { cancelPass } from "./actions";

const BADGE_CLASSES: Record<DisplayStatus, string> = {
  active: "bg-success text-white",
  upcoming: "bg-accent text-white",
  used: "bg-navy/10 text-navy/70",
  expired: "bg-navy/10 text-navy/50",
  cancelled: "bg-danger/10 text-danger",
};

const STATUS_ICONS: Record<DisplayStatus, typeof CheckCircle2> = {
  active: CheckCircle2,
  upcoming: Clock,
  used: History,
  expired: CalendarClock,
  cancelled: XCircle,
};

type PassRow = {
  id: string;
  code: string;
  visitor_name: string;
  vehicle_plate: string | null;
  pass_type: "one_visit" | "recurring";
  status: string;
  valid_from: string;
  valid_until: string;
  arrival_time_start: string;
  arrival_time_end: string;
};

function PassCard({ pass, lastArrival }: { pass: PassRow & { display: DisplayStatus }; lastArrival?: string }) {
  const StatusIcon = STATUS_ICONS[pass.display];

  return (
    <li className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-lg font-semibold text-navy">{pass.visitor_name}</p>
          <p className="flex items-center gap-1.5 text-sm text-navy/60">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {pass.pass_type === "one_visit" ? formatHarareDateShort(pass.valid_from) : "Recurring"}
            {" · "}
            {formatTime12h(pass.arrival_time_start)}&ndash;{formatTime12h(pass.arrival_time_end)}
          </p>
          {pass.vehicle_plate ? (
            <p className="flex items-center gap-1.5 text-sm text-navy/60">
              <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {pass.vehicle_plate}
            </p>
          ) : null}
        </div>
        <span
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${BADGE_CLASSES[pass.display]}`}
        >
          <StatusIcon className="h-3 w-3" aria-hidden="true" />
          {STATUS_LABELS[pass.display]}
        </span>
      </div>

      <PassCodeChip code={pass.code} />

      {lastArrival ? (
        <p className="flex items-center gap-1.5 text-sm font-medium text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Arrived {formatHarareDateTime(lastArrival)}
        </p>
      ) : null}

      {pass.display === "active" || pass.display === "upcoming" ? (
        <form action={cancelPass.bind(null, pass.id)}>
          <SubmitTextButton className="text-sm font-semibold text-danger active:opacity-70">
            Cancel this pass
          </SubmitTextButton>
        </form>
      ) : null}
    </li>
  );
}

export default async function ResidentHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "resident") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const { data: passes } = await supabase
    .from("visitor_passes")
    .select(
      "id, code, visitor_name, vehicle_plate, pass_type, status, valid_from, valid_until, arrival_time_start, arrival_time_end",
    )
    .eq("resident_id", profile.id)
    .order("valid_from", { ascending: true });

  const today = harareToday();
  const rows = (passes ?? []).map((pass) => ({ ...pass, display: computeDisplayStatus(pass, today) }));

  const passIds = rows.map((r) => r.id);
  const lastArrivalByPass: Record<string, string> = {};
  if (passIds.length > 0) {
    const { data: arrivals } = await supabase
      .from("entry_log")
      .select("pass_id, time_in")
      .in("pass_id", passIds)
      .eq("result", "allowed")
      .order("time_in", { ascending: false });

    for (const row of arrivals ?? []) {
      if (row.pass_id && !lastArrivalByPass[row.pass_id]) {
        lastArrivalByPass[row.pass_id] = row.time_in;
      }
    }
  }

  const activeNow = rows.filter((r) => r.display === "active").sort((a, b) => a.valid_from.localeCompare(b.valid_from));
  const upcoming = rows.filter((r) => r.display === "upcoming").sort((a, b) => a.valid_from.localeCompare(b.valid_from));
  const past = rows
    .filter((r) => r.display === "used" || r.display === "expired" || r.display === "cancelled")
    .sort((a, b) => b.valid_from.localeCompare(a.valid_from));

  return (
    <RoleShell badge="Resident" fullName={profile.full_name} estateName={estateName}>
      <LinkButton href="/resident/new" icon={<Plus className="h-5 w-5" aria-hidden="true" />} size="lg">
        New visitor pass
      </LinkButton>

      {rows.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visitors yet.</p>
          <p className="mt-2 text-sm text-navy/60">
            Create a pass above to get a code you can send on WhatsApp.
          </p>
        </div>
      ) : (
        <>
          {activeNow.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-success">Happening now</h2>
              <ul className="flex flex-col gap-3">
                {activeNow.map((pass) => (
                  <PassCard key={pass.id} pass={pass} lastArrival={lastArrivalByPass[pass.id]} />
                ))}
              </ul>
            </section>
          ) : null}

          {upcoming.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-accent">Upcoming</h2>
              <ul className="flex flex-col gap-3">
                {upcoming.map((pass) => (
                  <PassCard key={pass.id} pass={pass} lastArrival={lastArrivalByPass[pass.id]} />
                ))}
              </ul>
            </section>
          ) : null}

          {past.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-navy/40">Past</h2>
              <ul className="flex flex-col gap-3">
                {past.map((pass) => (
                  <PassCard key={pass.id} pass={pass} lastArrival={lastArrivalByPass[pass.id]} />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </RoleShell>
  );
}
