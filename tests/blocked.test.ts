import { describe, expect, test } from "vitest";
import { isVisitorBlocked } from "@/lib/gate-check";

describe("isVisitorBlocked", () => {
  test("matches a blocked name, case-insensitively", () => {
    const blocked = [{ visitor_name: "John Banda", vehicle_plate: null }];
    expect(isVisitorBlocked(blocked, "john banda", null)).toBe(true);
  });

  test("matches a blocked plate, ignoring spacing and case", () => {
    const blocked = [{ visitor_name: null, vehicle_plate: "ABC 1234" }];
    expect(isVisitorBlocked(blocked, "Someone Else", "abc1234")).toBe(true);
  });

  test("does not match an unrelated visitor", () => {
    const blocked = [{ visitor_name: "John Banda", vehicle_plate: "ABC 1234" }];
    expect(isVisitorBlocked(blocked, "Jane Doe", "XYZ 9999")).toBe(false);
  });

  test("an empty blocked list never matches", () => {
    expect(isVisitorBlocked([], "Anyone", "ANY123")).toBe(false);
  });

  test("a visitor with no plate is not falsely matched by a blocked null plate", () => {
    const blocked = [{ visitor_name: null, vehicle_plate: null }];
    expect(isVisitorBlocked(blocked, "Someone", null)).toBe(false);
  });
});
