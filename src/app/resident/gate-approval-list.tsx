"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, PhoneCall, ShieldCheck, User, XCircle } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareDateTime } from "@/lib/time";
import { GateApprovalCard } from "./gate-approval-card";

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

// Visitors a resident approved (or turned away) by phone at the gate, with
// no code involved. Shown separately from passes since these were never
// passes to begin with - "Approved at the gate" makes that distinction
// clear instead of looking like a missing or broken pass. Swipe one right
// to dismiss it from this screen only; it stays in the manager/guard logs.
export function GateApprovalList({
  approvals,
  onDismiss,
}: {
  approvals: GateApprovalRow[];
  onDismiss: (entryId: string) => Promise<void>;
}) {
  const [items, setItems] = useState(approvals);

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-navy/40">
        <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Approved at the gate
      </h2>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {items.map((entry) => (
          <GateApprovalCard
            key={entry.id}
            onSwiped={() => {
              setItems((prev) => prev.filter((e) => e.id !== entry.id));
              onDismiss(entry.id);
            }}
          >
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
          </GateApprovalCard>
        ))}
      </ul>
    </section>
  );
}
