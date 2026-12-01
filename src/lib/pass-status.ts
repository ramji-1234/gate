// The database only stores "active", "used", "cancelled" or "expired".
// We never write "expired" ourselves: it is worked out here, on the fly,
// by comparing today's date (in Harare) to the pass's valid_until date.
// This way nothing needs a background job to flip passes over at midnight.
export type DisplayStatus = "cancelled" | "used" | "upcoming" | "active" | "expired";

export function computeDisplayStatus(
  pass: { status: string; valid_from: string; valid_until: string },
  todayIso: string,
): DisplayStatus {
  if (pass.status === "cancelled") return "cancelled";
  if (pass.status === "used") return "used";
  if (todayIso < pass.valid_from) return "upcoming";
  if (todayIso > pass.valid_until) return "expired";
  return "active";
}

export const STATUS_LABELS: Record<DisplayStatus, string> = {
  cancelled: "Cancelled",
  used: "Used",
  upcoming: "Upcoming",
  active: "Active",
  expired: "Expired",
};
