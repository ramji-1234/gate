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
