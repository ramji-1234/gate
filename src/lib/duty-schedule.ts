import { formatHarareDateShort, harareDateOf } from "./time";

export type DutyShiftKey = "day" | "night";

// Fixed shift times for the whole estate - not manager-configurable yet,
// just a sensible two-shift split to start from.
export const DUTY_SHIFTS: Record<DutyShiftKey, { label: string; start: string; end: string }> = {
  day: { label: "Day", start: "06:00", end: "18:00" },
  night: { label: "Night", start: "18:00", end: "06:00" },
};

export const DUTY_SHIFT_KEYS = Object.keys(DUTY_SHIFTS) as DutyShiftKey[];

// A Harare calendar date `days` away from the given one (negative goes back).
function shiftIsoDate(dateIso: string, days: number): string {
  const d = new Date(`${dateIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return harareDateOf(d);
}

// 1 = Monday .. 7 = Sunday, matching the recurring_days column's convention.
function isoDowOf(dateIso: string): number {
  const dow = new Date(`${dateIso}T00:00:00Z`).getUTCDay();
  return dow === 0 ? 7 : dow;
}

// The Monday-to-Sunday week (as 7 Harare calendar dates) containing `dateIso`.
export function weekDatesContaining(dateIso: string): string[] {
  const monday = shiftIsoDate(dateIso, -(isoDowOf(dateIso) - 1));
  return Array.from({ length: 7 }, (_, i) => shiftIsoDate(monday, i));
}

// The same weekday one or more weeks earlier/later - used for the
// schedule page's previous/next week navigation.
export function shiftByWeek(dateIso: string, weeks: number): string {
  return shiftIsoDate(dateIso, weeks * 7);
}

export type ScheduleEntryForShare = {
  duty_date: string;
  shift: DutyShiftKey;
  status: "scheduled" | "cancelled";
  guard_name: string;
};

// Builds a plain-text duty roster for sharing over WhatsApp/SMS: every
// date in the given range gets a line per shift listing who's assigned,
// or "Unassigned" so a gap in the roster is just as visible as a name.
// Cancelled entries are left out - they're no longer actually on duty.
export function buildScheduleShareText(
  estateName: string,
  dates: string[],
  entries: ScheduleEntryForShare[],
): string {
  const namesByDateShift = new Map<string, string[]>();
  for (const entry of entries) {
    if (entry.status !== "scheduled") continue;
    const key = `${entry.duty_date}|${entry.shift}`;
    const names = namesByDateShift.get(key) ?? [];
    names.push(entry.guard_name);
    namesByDateShift.set(key, names);
  }

  const lines = [`Duty schedule - ${estateName}`];
  for (const date of dates) {
    lines.push("", formatHarareDateShort(date));
    for (const shiftKey of DUTY_SHIFT_KEYS) {
      const names = namesByDateShift.get(`${date}|${shiftKey}`) ?? [];
      lines.push(`${DUTY_SHIFTS[shiftKey].label}: ${names.length > 0 ? names.join(", ") : "Unassigned"}`);
    }
  }
  return lines.join("\n");
}
