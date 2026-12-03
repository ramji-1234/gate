// The gate-check rules, kept separate from any database code so they can
// be tested on their own. Given a pass (or none) and today's Harare date,
// time and day of week, this works out whether a code should be let
// through, and if not, exactly why.
export type GateReason =
  | "not_found"
  | "cancelled"
  | "used"
  | "blocked"
  | "not_yet_valid"
  | "expired"
  | "verification_unavailable";

export const REASON_LABELS: Record<GateReason, string> = {
  not_found: "Code not found",
  cancelled: "This pass was cancelled",
  used: "This code has already been used",
  blocked: "This visitor is blocked",
  not_yet_valid: "This code is not valid yet",
  expired: "This code has expired",
  verification_unavailable: "Could not verify this visitor right now. Contact the estate manager.",
};

export type PassForGateCheck = {
  status: string;
  pass_type: "one_visit" | "recurring";
  valid_from: string;
  valid_until: string;
  arrival_time_start: string;
  arrival_time_end: string;
  recurring_days: number[] | null;
};

export type GateCheckResult = { ok: true } | { ok: false; reason: GateReason };

export function evaluatePassValidity(
  pass: PassForGateCheck | null,
  isBlocked: boolean,
  now: { today: string; time: string; isoDow: number },
): GateCheckResult {
  if (!pass) return { ok: false, reason: "not_found" };
  if (pass.status === "cancelled") return { ok: false, reason: "cancelled" };
  if (pass.status === "used") return { ok: false, reason: "used" };
  if (isBlocked) return { ok: false, reason: "blocked" };

  if (now.today < pass.valid_from) return { ok: false, reason: "not_yet_valid" };
  if (now.today > pass.valid_until) return { ok: false, reason: "expired" };

  if (pass.pass_type === "recurring" && !(pass.recurring_days ?? []).includes(now.isoDow)) {
    return { ok: false, reason: "not_yet_valid" };
  }

  if (now.time < pass.arrival_time_start.slice(0, 5)) return { ok: false, reason: "not_yet_valid" };
  if (now.time > pass.arrival_time_end.slice(0, 5)) return { ok: false, reason: "expired" };

  return { ok: true };
}

// The manager's blocked list matches by name or vehicle plate (not phone).
// Matching is case-insensitive, and plates ignore spacing ("ABC 123" blocks "ABC123").
export type BlockedEntry = { visitor_name: string | null; vehicle_plate: string | null };

export function isVisitorBlocked(
  blockedEntries: BlockedEntry[],
  visitorName: string,
  vehiclePlate: string | null,
): boolean {
  const normalizedName = visitorName.trim().toLowerCase();
  const normalizedPlate = (vehiclePlate ?? "").replace(/\s+/g, "").toUpperCase();

  return blockedEntries.some((entry) => {
    if (entry.visitor_name && entry.visitor_name.trim().toLowerCase() === normalizedName) {
      return true;
    }
    if (entry.vehicle_plate && normalizedPlate) {
      if (entry.vehicle_plate.replace(/\s+/g, "").toUpperCase() === normalizedPlate) return true;
    }
    return false;
  });
}
