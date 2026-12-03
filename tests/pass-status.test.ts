import { describe, expect, test } from "vitest";
import { computeDisplayStatus } from "@/lib/pass-status";

describe("computeDisplayStatus", () => {
  const base = { status: "active", valid_from: "2026-06-10", valid_until: "2026-06-10" };

  test("a cancelled pass always shows as cancelled", () => {
    expect(computeDisplayStatus({ ...base, status: "cancelled" }, "2026-06-10")).toBe("cancelled");
  });

  test("a used pass always shows as used", () => {
    expect(computeDisplayStatus({ ...base, status: "used" }, "2026-06-10")).toBe("used");
  });

  test("an active pass before its window shows as upcoming", () => {
    expect(computeDisplayStatus(base, "2026-06-01")).toBe("upcoming");
  });

  test("an active pass inside its window shows as active", () => {
    expect(computeDisplayStatus(base, "2026-06-10")).toBe("active");
  });

  test("an active pass past its window shows as expired", () => {
    expect(computeDisplayStatus(base, "2026-06-11")).toBe("expired");
  });

  test("a recurring pass is active anywhere inside its date range", () => {
    const recurring = { status: "active", valid_from: "2026-06-01", valid_until: "2026-06-30" };
    expect(computeDisplayStatus(recurring, "2026-06-15")).toBe("active");
    expect(computeDisplayStatus(recurring, "2026-05-31")).toBe("upcoming");
    expect(computeDisplayStatus(recurring, "2026-07-01")).toBe("expired");
  });
});
