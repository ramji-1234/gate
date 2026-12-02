// Africa/Harare is UTC+2 all year round (no daylight saving), but the
// server this app runs on is usually set to UTC. Always go through these
// helpers instead of `new Date()` directly, so "today" means today in
// Harare, not wherever the server happens to be.
const HARARE_TZ = "Africa/Harare";

// The Harare calendar date (YYYY-MM-DD) a given instant falls on.
export function harareDateOf(instant: Date | string): string {
  const date = typeof instant === "string" ? new Date(instant) : instant;
  return new Intl.DateTimeFormat("en-CA", { timeZone: HARARE_TZ }).format(date);
}

export function harareToday(): string {
  return harareDateOf(new Date());
}

// A Harare calendar date `days` before today, e.g. harareDaysAgo(7) a week ago.
export function harareDaysAgo(days: number): string {
  const d = new Date(`${harareToday()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return harareDateOf(d);
}

// "Good morning" / "Good afternoon" / "Good evening", based on the current
// hour in Harare. Used for the time-aware greeting in the app header.
export function harareGreeting(): string {
  const hour = parseInt(harareNowTime().split(":")[0], 10);
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// A short weekday name for a Harare calendar date, e.g. "Mon". Used for
// compact chart axis labels.
export function harareWeekdayShort(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: HARARE_TZ, weekday: "short" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

// A full weekday name for a Harare calendar date, e.g. "Monday". Used for
// the dashboard's day-of-week picker.
export function harareWeekdayLong(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: HARARE_TZ, weekday: "long" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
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

// Compact day-month-year for lists and cards, e.g. "2 Dec 2026".
export function formatHarareDateShort(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: HARARE_TZ,
    day: "numeric",
    month: "short",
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

// "HH:MM" in Harare, for comparing against a pass's arrival window. This
// is for the gate-check LOGIC only (string comparison against stored
// "HH:MM" columns) — never use it for anything shown to a person. For
// that, use formatTime12h below instead.
export function harareNowTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: HARARE_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

// Turns a stored 24-hour "HH:MM" (or "HH:MM:SS") time into a 12-hour
// display string, e.g. "14:30" -> "2:30 PM", but drops a ":00" minute,
// e.g. "08:00" -> "8 AM". Display only.
export function formatTime12h(time: string): string {
  const [hoursStr, minutesStr] = time.split(":");
  const hours24 = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr, 10);
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return minutes === 0 ? `${hours12} ${period}` : `${hours12}:${minutesStr} ${period}`;
}

// Just the 12-hour clock time out of a full timestamp, e.g. "2:30 PM" or
// "2 PM" when the minutes are exactly on the hour. Used where the date is
// already obvious from context (e.g. "today's visits").
export function formatHarareClockTime(isoTimestamp: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: HARARE_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(isoTimestamp));
  const hour = parts.find((p) => p.type === "hour")?.value ?? "";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "";
  const period = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
  return minute === "00" ? `${hour} ${period}` : `${hour}:${minute} ${period}`;
}

// A full Harare date and time for display, day-month-year order with a
// 12-hour clock, e.g. "2 Dec 2026, 2:30 PM". Used for things that
// actually happened (an entry log row), not a pass's own date/time
// fields (those go through formatHarareDateShort + formatTime12h).
export function formatHarareDateTime(isoTimestamp: string): string {
  const datePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: HARARE_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(isoTimestamp));
  return `${datePart}, ${formatHarareClockTime(isoTimestamp)}`;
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
  const start = formatTime12h(pass.arrival_time_start);
  const end = formatTime12h(pass.arrival_time_end);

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
