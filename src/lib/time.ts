// Africa/Harare is UTC+2 all year round (no daylight saving), but the
// server this app runs on is usually set to UTC. Always go through these
// helpers instead of `new Date()` directly, so "today" means today in
// Harare, not wherever the server happens to be.
const HARARE_TZ = "Africa/Harare";

export function harareToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: HARARE_TZ }).format(new Date());
}

export function formatHarareDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: HARARE_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export const WEEKDAY_NAMES: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  7: "Sunday",
};

const SHORT_WEEKDAY_TO_ISODOW: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

// 1 = Monday .. 7 = Sunday, matching the recurring_days column's convention.
export function harareIsoDow(): number {
  const short = new Intl.DateTimeFormat("en-US", { timeZone: HARARE_TZ, weekday: "short" }).format(new Date());
  return SHORT_WEEKDAY_TO_ISODOW[short];
}

// "HH:MM" in Harare, for comparing against a pass's arrival window.
export function harareNowTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: HARARE_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

// The UTC instants a given Harare calendar day starts and ends at, as
// ISO strings ready to use in a `time_in >= start and time_in < end` query.
// Harare's offset (+02:00) never changes, so this is a plain, safe add.
export function harareDayRangeUtc(dateIso: string): { start: string; end: string } {
  const start = new Date(`${dateIso}T00:00:00+02:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export type PassWindow = {
  pass_type: "one_visit" | "recurring";
  valid_from: string;
  valid_until: string;
  arrival_time_start: string;
  arrival_time_end: string;
  recurring_days: number[] | null;
};

// A plain-English phrase describing when a pass works, e.g.
// "on 2 December 2026, between 08:00 and 18:00" or
// "every Saturday, between 08:00 and 12:00, from 1 December 2026 to 31 December 2026".
export function describeValidWindow(pass: PassWindow): string {
  const start = pass.arrival_time_start.slice(0, 5);
  const end = pass.arrival_time_end.slice(0, 5);

  if (pass.pass_type === "one_visit") {
    return `on ${formatHarareDate(pass.valid_from)}, between ${start} and ${end}`;
  }

  const days = (pass.recurring_days ?? [])
    .slice()
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_NAMES[d])
    .join(", ");
  return `every ${days}, between ${start} and ${end}, from ${formatHarareDate(pass.valid_from)} to ${formatHarareDate(pass.valid_until)}`;
}
