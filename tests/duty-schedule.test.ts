import { describe, expect, test } from "vitest";
import { buildScheduleShareText, shiftByWeek, weekDatesContaining } from "@/lib/duty-schedule";

describe("weekDatesContaining", () => {
  test("a Thursday returns its own Monday-to-Sunday week", () => {
    expect(weekDatesContaining("2026-12-03")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });

  test("a Monday returns a week starting on itself", () => {
    expect(weekDatesContaining("2026-12-07")[0]).toBe("2026-12-07");
  });

  test("a Sunday returns a week ending on itself", () => {
    expect(weekDatesContaining("2026-12-06")[6]).toBe("2026-12-06");
  });

  test("handles a week that spans a month boundary", () => {
    expect(weekDatesContaining("2026-12-01")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });
});

describe("shiftByWeek", () => {
  test("moves forward a week", () => {
    expect(shiftByWeek("2026-12-01", 1)).toBe("2026-12-08");
  });

  test("moves back a week", () => {
    expect(shiftByWeek("2026-12-01", -1)).toBe("2026-11-24");
  });

  test("zero weeks is a no-op", () => {
    expect(shiftByWeek("2026-12-01", 0)).toBe("2026-12-01");
  });
});

describe("buildScheduleShareText", () => {
  const dates = ["2026-12-01", "2026-12-02"];

  test("lists each date's shifts with their assigned guards", () => {
    const text = buildScheduleShareText("Example Estate", dates, [
      { duty_date: "2026-12-01", shift: "day", status: "scheduled", guard_name: "John Moyo" },
      { duty_date: "2026-12-01", shift: "night", status: "scheduled", guard_name: "Peter Banda" },
      { duty_date: "2026-12-02", shift: "day", status: "scheduled", guard_name: "John Moyo" },
    ]);

    expect(text).toBe(
      [
        "Duty schedule - Example Estate",
        "",
        "1 Dec 2026",
        "Day: John Moyo",
        "Night: Peter Banda",
        "",
        "2 Dec 2026",
        "Day: John Moyo",
        "Night: Unassigned",
      ].join("\n"),
    );
  });

  test("joins multiple guards on the same date and shift", () => {
    const text = buildScheduleShareText(
      "Example Estate",
      ["2026-12-01"],
      [
        { duty_date: "2026-12-01", shift: "day", status: "scheduled", guard_name: "John Moyo" },
        { duty_date: "2026-12-01", shift: "day", status: "scheduled", guard_name: "Peter Banda" },
      ],
    );

    expect(text).toContain("Day: John Moyo, Peter Banda");
  });

  test("leaves out cancelled entries, showing the shift as unassigned", () => {
    const text = buildScheduleShareText(
      "Example Estate",
      ["2026-12-01"],
      [{ duty_date: "2026-12-01", shift: "day", status: "cancelled", guard_name: "John Moyo" }],
    );

    expect(text).toContain("Day: Unassigned");
    expect(text).not.toContain("John Moyo");
  });

  test("a date with no entries at all shows both shifts as unassigned", () => {
    const text = buildScheduleShareText("Example Estate", ["2026-12-01"], []);
    expect(text).toContain("Day: Unassigned");
    expect(text).toContain("Night: Unassigned");
  });
});
