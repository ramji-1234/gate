import { afterEach, describe, expect, test, vi } from "vitest";
import {
  formatHarareClockTime,
  formatHarareDateShort,
  formatHarareDateTime,
  formatTime12h,
  harareDateOf,
  harareDayRangeUtc,
  harareDaysAgo,
  harareGreeting,
  harareWeekdayShort,
} from "@/lib/time";

describe("harareDayRangeUtc", () => {
  test("a Harare day starts at 22:00 UTC the previous day and ends 24 hours later", () => {
    const { start, end } = harareDayRangeUtc("2026-12-02");
    expect(start).toBe("2026-12-01T22:00:00.000Z");
    expect(end).toBe("2026-12-02T22:00:00.000Z");
  });
});

describe("formatTime12h", () => {
  test("midnight is 12 AM, dropping the :00", () => {
    expect(formatTime12h("00:00")).toBe("12 AM");
  });

  test("morning stays AM", () => {
    expect(formatTime12h("08:05")).toBe("8:05 AM");
  });

  test("on-the-hour drops the :00", () => {
    expect(formatTime12h("08:00")).toBe("8 AM");
  });

  test("noon is 12 PM, dropping the :00", () => {
    expect(formatTime12h("12:00")).toBe("12 PM");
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

  test("drops the :00 minutes on the hour", () => {
    expect(formatHarareClockTime("2026-12-02T10:00:00Z")).toBe("12 PM");
  });
});

describe("formatHarareDateTime", () => {
  test("combines a short date with a 12-hour time", () => {
    // 10:30 UTC on 2 Dec 2026 is 12:30 PM in Harare (UTC+2)
    expect(formatHarareDateTime("2026-12-02T10:30:00Z")).toBe("2 Dec 2026, 12:30 PM");
  });
});

describe("harareDateOf", () => {
  test("gives the Harare calendar date for an instant", () => {
    // 23:30 UTC on 1 Dec is already 1:30 AM on 2 Dec in Harare (UTC+2)
    expect(harareDateOf("2026-12-01T23:30:00Z")).toBe("2026-12-02");
  });
});

describe("harareDaysAgo", () => {
  test("subtracts whole calendar days from today", () => {
    const sevenDaysAgo = harareDaysAgo(7);
    const { start: todayStart } = harareDayRangeUtc(harareDateOf(new Date()));
    const { start: sevenDaysAgoStart } = harareDayRangeUtc(sevenDaysAgo);
    const diffDays = (new Date(todayStart).getTime() - new Date(sevenDaysAgoStart).getTime()) / 86_400_000;
    expect(diffDays).toBe(7);
  });
});

describe("harareWeekdayShort", () => {
  test("gives a short weekday name", () => {
    // 2 Dec 2026 is a Wednesday
    expect(harareWeekdayShort("2026-12-02")).toBe("Wed");
  });
});

describe("harareGreeting", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("is a morning greeting before noon in Harare", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T08:00:00Z")); // 10:00 in Harare
    expect(harareGreeting()).toBe("Good morning");
  });

  test("is an afternoon greeting from noon to 5pm in Harare", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T11:00:00Z")); // 13:00 in Harare
    expect(harareGreeting()).toBe("Good afternoon");
  });

  test("is an evening greeting after 5pm in Harare", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T16:00:00Z")); // 18:00 in Harare
    expect(harareGreeting()).toBe("Good evening");
  });
});
