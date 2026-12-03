import { describe, expect, test } from "vitest";
import { evaluatePassValidity, type PassForGateCheck } from "@/lib/gate-check";

const NOW = { today: "2026-06-10", time: "10:00", isoDow: 3 }; // a Wednesday

function onePass(overrides: Partial<PassForGateCheck> = {}): PassForGateCheck {
  return {
    status: "active",
    pass_type: "one_visit",
    valid_from: "2026-06-10",
    valid_until: "2026-06-10",
    arrival_time_start: "08:00",
    arrival_time_end: "18:00",
    recurring_days: null,
    ...overrides,
  };
}

describe("evaluatePassValidity", () => {
  test("no pass at all is not found", () => {
    expect(evaluatePassValidity(null, false, NOW)).toEqual({ ok: false, reason: "not_found" });
  });

  test("a cancelled pass is denied as cancelled, even inside its window", () => {
    expect(evaluatePassValidity(onePass({ status: "cancelled" }), false, NOW)).toEqual({
      ok: false,
      reason: "cancelled",
    });
  });

  test("a used pass is denied as used, even inside its window", () => {
    expect(evaluatePassValidity(onePass({ status: "used" }), false, NOW)).toEqual({
      ok: false,
      reason: "used",
    });
  });

  test("a blocked visitor is denied as blocked, even with a valid pass", () => {
    expect(evaluatePassValidity(onePass(), true, NOW)).toEqual({ ok: false, reason: "blocked" });
  });

  test("a pass whose date has not started yet is not yet valid", () => {
    const pass = onePass({ valid_from: "2026-06-11", valid_until: "2026-06-11" });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: false, reason: "not_yet_valid" });
  });

  test("a pass whose date has passed is expired", () => {
    const pass = onePass({ valid_from: "2026-06-09", valid_until: "2026-06-09" });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: false, reason: "expired" });
  });

  test("arriving before the window opens is not yet valid", () => {
    const pass = onePass({ arrival_time_start: "11:00", arrival_time_end: "18:00" });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: false, reason: "not_yet_valid" });
  });

  test("arriving after the window closes is expired", () => {
    const pass = onePass({ arrival_time_start: "06:00", arrival_time_end: "09:00" });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: false, reason: "expired" });
  });

  test("a pass inside its date and time window is valid", () => {
    expect(evaluatePassValidity(onePass(), false, NOW)).toEqual({ ok: true });
  });

  test("a recurring pass on one of its chosen days, inside the window, is valid", () => {
    const pass = onePass({
      pass_type: "recurring",
      valid_from: "2026-06-01",
      valid_until: "2026-06-30",
      recurring_days: [3, 6], // Wednesday and Saturday
    });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: true });
  });

  test("a recurring pass on a day that is not chosen is not yet valid", () => {
    const pass = onePass({
      pass_type: "recurring",
      valid_from: "2026-06-01",
      valid_until: "2026-06-30",
      recurring_days: [6], // Saturday only, but NOW is a Wednesday
    });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: false, reason: "not_yet_valid" });
  });

  test("a recurring pass still respects its own arrival window on a valid day", () => {
    const pass = onePass({
      pass_type: "recurring",
      valid_from: "2026-06-01",
      valid_until: "2026-06-30",
      recurring_days: [3],
      arrival_time_start: "14:00",
      arrival_time_end: "18:00",
    });
    expect(evaluatePassValidity(pass, false, NOW)).toEqual({ ok: false, reason: "not_yet_valid" });
  });
});
