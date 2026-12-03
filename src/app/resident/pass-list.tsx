"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Car, CheckCircle2, Clock, History, LogOut, Pencil, Search, Share2, XCircle } from "lucide-react";
import { PassCodeChip } from "@/components/pass-code-chip";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast-provider";
import { STATUS_LABELS, type DisplayStatus } from "@/lib/pass-status";
import { formatHarareDateShort, formatHarareDateTime, formatTime12h } from "@/lib/time";
import { buildExitCodeMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { cancelPass, generateExitCode, updateArrivalWindow } from "./actions";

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

export type PassRow = {
  id: string;
  code: string;
  visitor_name: string;
  visitor_phone: string;
  vehicle_plate: string | null;
  pass_type: "one_visit" | "recurring";
  status: string;
  valid_from: string;
  valid_until: string;
  arrival_time_start: string;
  arrival_time_end: string;
  pass_kind: "entry" | "exit";
  linked_pass_id: string | null;
  display: DisplayStatus;
};

export type LastArrival = {
  id: string;
  timeIn: string;
  exitCode: string | null;
  exitConfirmedAt: string | null;
};

const timeInputClass =
  "h-11 flex-1 rounded-[14px] border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

function ArrivalTimeEditor({ pass, onDone }: { pass: PassRow; onDone: () => void }) {
  const [start, setStart] = useState(pass.arrival_time_start.slice(0, 5));
  const [end, setEnd] = useState(pass.arrival_time_end.slice(0, 5));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateArrivalWindow(pass.id, { arrivalStart: start, arrivalEnd: end });
      if (!res.ok) {
        setError(res.message ?? "Something went wrong.");
        return;
      }
      showToast("success", "Arrival time updated");
      router.refresh();
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-t border-navy/10 pt-3">
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : null}
      <div className="flex gap-2">
        <input
          type="time"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          required
          className={timeInputClass}
        />
        <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} required className={timeInputClass} />
      </div>
      <div className="flex gap-4">
        <Button type="submit" size="sm" fullWidth={false} loading={pending} loadingText="Saving...">
          Save
        </Button>
        <button
          type="button"
          onClick={onDone}
          className="text-sm font-semibold text-navy/50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function ExitCodeControl({
  entryLogId,
  code,
  visitorName,
  visitorPhone,
  estateName,
}: {
  entryLogId: string;
  code: string | null;
  visitorName: string;
  visitorPhone: string;
  estateName: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function generate() {
    setError(null);
    startTransition(async () => {
      const res = await generateExitCode(entryLogId);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.refresh();
    });
  }

  if (code) {
    const shareLink = buildWhatsAppLink(visitorPhone, buildExitCodeMessage(visitorName, code, estateName));
    return (
      <div className="flex flex-col gap-2 border-t border-navy/10 pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-navy/50">
          Exit code - show this to the guard when leaving
        </p>
        <PassCodeChip code={code} />
        <a
          href={shareLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm font-semibold text-accent"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Share
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 border-t border-navy/10 pt-3">
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : null}
      <Button size="sm" fullWidth={false} loading={pending} loadingText="Generating..." onClick={generate}>
        Generate exit code
      </Button>
    </div>
  );
}

function PassCard({
  pass,
  lastArrival,
  estateName,
  linkedVisitorName,
}: {
  pass: PassRow;
  lastArrival?: LastArrival;
  estateName: string;
  linkedVisitorName?: string;
}) {
  const StatusIcon = STATUS_ICONS[pass.display];
  const [editingTime, setEditingTime] = useState(false);
  const canEditTime = pass.display === "active" || pass.display === "upcoming";
  // Not tied to pass.display - a recurring pass stays "active" across every
  // visit, so gating on "used" (which only ever happens for a one_visit
  // pass) would hide this for every recurring visitor. What actually
  // matters is whether there's a logged arrival for this pass that hasn't
  // exited yet, same condition the server itself checks. Only applies to
  // entry-kind passes - an exit-kind pass's own code already lets the
  // guest leave, so there's nothing to additionally generate here.
  const canGenerateExitCode = pass.pass_kind === "entry" && lastArrival != null && !lastArrival.exitConfirmedAt;

  return (
    <li className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1.5 text-lg font-semibold text-navy">
            {pass.visitor_name}
            {pass.pass_kind === "exit" ? (
              <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-navy/10 px-2 py-0.5 text-xs font-semibold text-navy/60">
                <LogOut className="h-3 w-3 shrink-0" aria-hidden="true" />
                Exit code
              </span>
            ) : null}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-navy/60">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {pass.pass_type === "one_visit" ? formatHarareDateShort(pass.valid_from) : "Recurring"}
            {" · "}
            {formatTime12h(pass.arrival_time_start)} - {formatTime12h(pass.arrival_time_end)}
          </p>
          {pass.vehicle_plate ? (
            <p className="flex items-center gap-1.5 text-sm text-navy/60">
              <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {pass.vehicle_plate}
            </p>
          ) : null}
          {pass.pass_kind === "exit" && linkedVisitorName ? (
            <p className="text-sm text-navy/60">Linked to {linkedVisitorName}&apos;s entry code</p>
          ) : null}
        </div>
        <span
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${BADGE_CLASSES[pass.display]}`}
        >
          <StatusIcon className="h-3 w-3" aria-hidden="true" />
          {STATUS_LABELS[pass.display]}
        </span>
      </div>

      {pass.pass_kind === "exit" ? (
        <p className="text-xs font-semibold uppercase tracking-wide text-navy/50">
          Show this to the guard when leaving
        </p>
      ) : null}
      <PassCodeChip code={pass.code} />

      {lastArrival ? (
        lastArrival.exitConfirmedAt ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-navy/60">
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Departed {formatHarareDateTime(lastArrival.exitConfirmedAt)}
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Arrived {formatHarareDateTime(lastArrival.timeIn)}
          </p>
        )
      ) : null}

      {editingTime ? (
        <ArrivalTimeEditor pass={pass} onDone={() => setEditingTime(false)} />
      ) : canEditTime ? (
        <div className="flex items-center justify-center gap-4">
          <Link
            href={`/resident/passes/${pass.id}`}
            className="flex items-center gap-1.5 text-sm font-semibold text-accent"
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Share
          </Link>
          <button
            type="button"
            onClick={() => setEditingTime(true)}
            className="flex items-center gap-1.5 text-sm font-semibold text-accent"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Edit time
          </button>
          <ConfirmDialog
            triggerLabel="Cancel pass"
            triggerClassName="text-sm font-semibold text-danger active:opacity-70"
            title="Cancel this pass?"
            description={`${pass.visitor_name} will no longer be able to use this code to enter.`}
            confirmLabel="Cancel pass"
            onConfirm={() => cancelPass(pass.id)}
          />
        </div>
      ) : null}

      {canGenerateExitCode ? (
        <ExitCodeControl
          entryLogId={lastArrival!.id}
          code={lastArrival!.exitCode}
          visitorName={pass.visitor_name}
          visitorPhone={pass.visitor_phone}
          estateName={estateName}
        />
      ) : null}
    </li>
  );
}

const GROUP_PREVIEW_COUNT = 6;

const TABS: { value: "all" | DisplayStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "upcoming", label: "Upcoming" },
  { value: "used", label: "Used" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
];

export function ResidentPassList({
  rows,
  lastArrivalByPass,
  estateName,
  visitorNameByPassId,
}: {
  rows: PassRow[];
  lastArrivalByPass: Record<string, LastArrival>;
  estateName: string;
  visitorNameByPassId: Record<string, string>;
}) {
  const [tab, setTab] = useState<"all" | DisplayStatus>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<{ active: boolean; upcoming: boolean; past: boolean }>({
    active: false,
    upcoming: false,
    past: false,
  });

  const trimmedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (tab !== "all" && r.display !== tab) return false;
      if (!trimmedQuery) return true;
      return (
        r.visitor_name.toLowerCase().includes(trimmedQuery) ||
        (r.vehicle_plate ?? "").toLowerCase().includes(trimmedQuery) ||
        r.code.includes(trimmedQuery)
      );
    });
  }, [rows, tab, trimmedQuery]);

  // With no search and the "All" tab selected, group passes the way
  // residents think about them (what's happening now vs. later vs. done),
  // instead of one flat list. Any other tab or an active search already
  // narrows things down enough that grouping would just add noise.
  const showGrouped = tab === "all" && trimmedQuery === "";

  const activeNow = showGrouped
    ? rows.filter((r) => r.display === "active").sort((a, b) => a.valid_from.localeCompare(b.valid_from))
    : [];
  const upcoming = showGrouped
    ? rows.filter((r) => r.display === "upcoming").sort((a, b) => a.valid_from.localeCompare(b.valid_from))
    : [];
  const past = showGrouped
    ? rows
        .filter((r) => r.display === "used" || r.display === "expired" || r.display === "cancelled")
        .sort((a, b) => b.valid_from.localeCompare(a.valid_from))
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by visitor, plate or code"
          className="h-12 w-full rounded-[20px] border border-navy/15 bg-white pl-11 pr-3 text-base text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>

      <div className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-transform duration-100 active:scale-95 ${
              tab === t.value ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No visitors yet.</p>
          <p className="mt-2 text-sm text-navy/60">Create a pass above to get a code you can send on WhatsApp.</p>
        </div>
      ) : showGrouped ? (
        <>
          {activeNow.length > 0 ? (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide text-success">Happening now</h2>
                {activeNow.length > GROUP_PREVIEW_COUNT ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => ({ ...e, active: !e.active }))}
                    className="text-sm font-semibold text-accent"
                  >
                    {expanded.active ? "Show less" : `View all ${activeNow.length}`}
                  </button>
                ) : null}
              </div>
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {(expanded.active ? activeNow : activeNow.slice(0, GROUP_PREVIEW_COUNT)).map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    lastArrival={lastArrivalByPass[pass.id]}
                    estateName={estateName}
                    linkedVisitorName={pass.linked_pass_id ? visitorNameByPassId[pass.linked_pass_id] : undefined}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          {upcoming.length > 0 ? (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide text-accent">Upcoming</h2>
                {upcoming.length > GROUP_PREVIEW_COUNT ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => ({ ...e, upcoming: !e.upcoming }))}
                    className="text-sm font-semibold text-accent"
                  >
                    {expanded.upcoming ? "Show less" : `View all ${upcoming.length}`}
                  </button>
                ) : null}
              </div>
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {(expanded.upcoming ? upcoming : upcoming.slice(0, GROUP_PREVIEW_COUNT)).map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    lastArrival={lastArrivalByPass[pass.id]}
                    estateName={estateName}
                    linkedVisitorName={pass.linked_pass_id ? visitorNameByPassId[pass.linked_pass_id] : undefined}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          {past.length > 0 ? (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide text-navy/40">Past</h2>
                {past.length > GROUP_PREVIEW_COUNT ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => ({ ...e, past: !e.past }))}
                    className="text-sm font-semibold text-accent"
                  >
                    {expanded.past ? "Show less" : `View all ${past.length}`}
                  </button>
                ) : null}
              </div>
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {(expanded.past ? past : past.slice(0, GROUP_PREVIEW_COUNT)).map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    lastArrival={lastArrivalByPass[pass.id]}
                    estateName={estateName}
                    linkedVisitorName={pass.linked_pass_id ? visitorNameByPassId[pass.linked_pass_id] : undefined}
                  />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : filtered.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">No passes match this search.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filtered.map((pass) => (
            <PassCard
              key={pass.id}
              pass={pass}
              lastArrival={lastArrivalByPass[pass.id]}
              estateName={estateName}
              linkedVisitorName={pass.linked_pass_id ? visitorNameByPassId[pass.linked_pass_id] : undefined}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
