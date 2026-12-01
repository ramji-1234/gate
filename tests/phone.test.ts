import { describe, expect, test } from "vitest";
import { normalizePhone } from "@/lib/phone";

describe("normalizePhone", () => {
  test("accepts local Zimbabwe 07x format", () => {
    expect(normalizePhone("0771234567")).toBe("+263771234567");
  });

  test("accepts local Zimbabwe format with spaces", () => {
    expect(normalizePhone("077 123 4567")).toBe("+263771234567");
  });

  test("accepts +263 format", () => {
    expect(normalizePhone("+263771234567")).toBe("+263771234567");
  });

  test("accepts +263 format with spaces", () => {
    expect(normalizePhone("+263 77 123 4567")).toBe("+263771234567");
  });

  test("accepts 263 format without a plus", () => {
    expect(normalizePhone("263771234567")).toBe("+263771234567");
  });

  test("accepts a South African number", () => {
    expect(normalizePhone("+27 82 123 4567")).toBe("+27821234567");
  });

  test("accepts a UK number", () => {
    expect(normalizePhone("+44 7911 123456")).toBe("+447911123456");
  });

  test("accepts a US number", () => {
    expect(normalizePhone("+1 212 555 0100")).toBe("+12125550100");
  });

  test("rejects a foreign-looking number with no country code and no plus", () => {
    expect(normalizePhone("0821234567")).toBeNull();
  });

  test("rejects a Zimbabwe number that is too short", () => {
    expect(normalizePhone("07712345")).toBeNull();
  });

  test("rejects a Zimbabwe number that is too long", () => {
    expect(normalizePhone("077123456789")).toBeNull();
  });

  test("rejects a Zimbabwe landline-shaped number (not starting with 7)", () => {
    expect(normalizePhone("0242123456")).toBeNull();
  });

  test("rejects letters", () => {
    expect(normalizePhone("call me maybe")).toBeNull();
  });

  test("rejects empty input", () => {
    expect(normalizePhone("")).toBeNull();
  });
});
