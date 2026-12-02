import { describe, expect, test } from "vitest";
import { harareDayRangeUtc } from "@/lib/time";

describe("harareDayRangeUtc", () => {
  test("a Harare day starts at 22:00 UTC the previous day and ends 24 hours later", () => {
    const { start, end } = harareDayRangeUtc("2026-12-02");
    expect(start).toBe("2026-12-01T22:00:00.000Z");
    expect(end).toBe("2026-12-02T22:00:00.000Z");
  });
});
