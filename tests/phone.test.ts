import { describe, expect, test } from "vitest";
import { normalizeZimPhone } from "@/lib/phone";

describe("normalizeZimPhone", () => {
  test("accepts local 07x format", () => {
    expect(normalizeZimPhone("0771234567")).toBe("+263771234567");
  });

  test("accepts local format with spaces", () => {
    expect(normalizeZimPhone("077 123 4567")).toBe("+263771234567");
  });

  test("accepts +263 format", () => {
    expect(normalizeZimPhone("+263771234567")).toBe("+263771234567");
  });

  test("accepts +263 format with spaces", () => {
    expect(normalizeZimPhone("+263 77 123 4567")).toBe("+263771234567");
  });

  test("accepts 263 format without a plus", () => {
    expect(normalizeZimPhone("263771234567")).toBe("+263771234567");
  });

  test("rejects a number that is too short", () => {
    expect(normalizeZimPhone("07712345")).toBeNull();
  });

  test("rejects a number that is too long", () => {
    expect(normalizeZimPhone("077123456789")).toBeNull();
  });

  test("rejects a landline-shaped number (not starting with 7)", () => {
    expect(normalizeZimPhone("0242123456")).toBeNull();
  });

  test("rejects letters", () => {
    expect(normalizeZimPhone("call me maybe")).toBeNull();
  });

  test("rejects empty input", () => {
    expect(normalizeZimPhone("")).toBeNull();
  });
});
