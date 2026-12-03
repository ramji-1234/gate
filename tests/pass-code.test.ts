import { describe, expect, test } from "vitest";
import { generatePassCode } from "@/lib/pass-code";

describe("generatePassCode", () => {
  test("is always exactly 6 digits", () => {
    for (let i = 0; i < 200; i++) {
      const code = generatePassCode();
      expect(code).toMatch(/^\d{6}$/);
    }
  });

  test("is not always the same code (sanity check it's random)", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generatePassCode()));
    expect(codes.size).toBeGreaterThan(1);
  });
});
