import { describe, expect, test } from "vitest";
import {
  formatHarareClockTime,
  formatHarareDateShort,
  formatHarareDateTime,
  formatTime12h,
  harareDayRangeUtc,
} from "@/lib/time";

describe("harareDayRangeUtc", () => {
  test("a Harare day starts at 22:00 UTC the previous day and ends 24 hours later", () => {
    const { start, end } = harareDayRangeUtc("2026-12-02");
    expect(start).toBe("2026-12-01T22:00:00.000Z");
    expect(end).toBe("2026-12-02T22:00:00.000Z");
  });
});

describe("formatTime12h", () => {
  test("midnight is 12:00 AM", () => {
    expect(formatTime12h("00:00")).toBe("12:00 AM");
  });

  test("morning stays AM", () => {
    expect(formatTime12h("08:05")).toBe("8:05 AM");
  });

  test("noon is 12:00 PM", () => {
    expect(formatTime12h("12:00")).toBe("12:00 PM");
  });

  test("afternoon converts to PM", () => {
    expect(formatTime12h("14:30")).toBe("2:30 PM");
  });

  test("late evening converts to PM", () => {
    expect(formatTime12h("23:59")).toBe("11:59 PM");
  });

  test("works with HH:MM:SS input too", () => {
    expect(formatTime12h("09:15:00")).toBe("9:15 AM");
  });
});

describe("formatHarareDateShort", () => {
  test("is in day-month-year order with a short month name", () => {
    expect(formatHarareDateShort("2026-12-02")).toBe("2 Dec 2026");
  });
});

describe("formatHarareClockTime", () => {
  test("gives just the 12-hour time", () => {
    expect(formatHarareClockTime("2026-12-02T10:30:00Z")).toBe("12:30 PM");
  });
});

describe("formatHarareDateTime", () => {
  test("combines a short date with a 12-hour time", () => {
    // 10:30 UTC on 2 Dec 2026 is 12:30 PM in Harare (UTC+2)
    expect(formatHarareDateTime("2026-12-02T10:30:00Z")).toBe("2 Dec 2026, 12:30 PM");
  });
});
