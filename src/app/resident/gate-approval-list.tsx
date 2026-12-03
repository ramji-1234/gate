"use client";

import { useRef, useState, type PointerEvent } from "react";
import { AlertCircle, CheckCircle2, ChevronRight, PhoneCall, ShieldCheck, User, XCircle } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareDateTime } from "@/lib/time";

export type GateApprovalRow = {
  id: string;
  visitor_name: string;
  result: "allowed" | "denied";
  reason: string | null;
  time_in: string;
  guard: { full_name: string; avatar_url: string | null } | null;
};

function reasonLabel(reason: string | null): string {
  if (!reason) return "";
  return REASON_LABELS[reason as GateReason] ?? reason;
}

const REVEAL_THRESHOLD = 60;

// Visitors a resident approved (or turned away) by phone at the gate, with
// no code involved - today's only. Tucked away by default behind a swipe,
// since it's not something a resident needs to see every time they open
// the app the way their own passes are; swipe right (or tap) to view it,
// tap again to put it away.
export function GateApprovalList({ approvals }: { approvals: GateApprovalRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef<number | null>(null);

  if (approvals.length === 0) {
    return null;
  }

  function handlePointerDown(e: PointerEvent<HTMLButtonElement>) {
    startXRef.current = e.clientX;
    setDragging(true);
  }

  function handlePointerMove(e: PointerEvent<HTMLButtonElement>) {
    if (!dragging || startXRef.current === null) return;
    const delta = e.clientX - startXRef.current;
    setDragX(Math.max(0, delta));
  }

  function endDrag() {
    if (!dragging) return;
    setDragging(false);
    startXRef.current = null;
    if (dragX > REVEAL_THRESHOLD) {
      setExpanded(true);
    }
    setDragX(0);
  }

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: dragging ? "none" : "transform 200ms ease-out",
          touchAction: "pan-y",
        }}
        className="swipe-hint flex items-center justify-between gap-2 rounded-[20px] bg-white p-4 text-left shadow-sm"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-navy">
          <PhoneCall className="h-4 w-4 shrink-0 text-navy/40" aria-hidden="true" />
          Swipe right to view approved at the gate ({approvals.length})
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-navy/40" aria-hidden="true" />
      </button>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setExpanded(false)}
        className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-navy/40"
      >
        <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Approved at the gate
        <span className="font-normal normal-case text-accent">Hide</span>
      </button>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {approvals.map((entry) => (
          <li key={entry.id} className="flex flex-col gap-2 rounded-[20px] bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-semibold text-navy">Guest: {entry.visitor_name}</p>
              <span
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                  entry.result === "allowed" ? "bg-success text-white" : "bg-danger/10 text-danger"
                }`}
              >
                {entry.result === "allowed" ? (
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <XCircle className="h-3 w-3" aria-hidden="true" />
                )}
                {entry.result === "allowed" ? "Let in" : "Turned away"}
              </span>
            </div>
            {entry.result === "denied" ? (
              <p className="flex items-center gap-1.5 text-xs text-danger">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {reasonLabel(entry.reason)}
              </p>
            ) : null}
            <div className="flex items-center gap-1.5 text-xs font-medium text-navy/50">
              <Avatar
                src={entry.guard?.avatar_url}
                size={16}
                fallback={<ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              />
              <span>
                {entry.guard?.full_name ?? "Unknown guard"} · {formatHarareDateTime(entry.time_in)}
              </span>
            </div>
            <div className="flex items-center justify-end gap-1.5 self-end text-xs font-medium text-navy/50">
              <span>You approved by phone</span>
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
