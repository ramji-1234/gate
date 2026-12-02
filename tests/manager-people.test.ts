import { describe, expect, test } from "vitest";
import { validateCreatePersonInput, type CreatePersonInput } from "@/lib/manager-people";

function input(overrides: Partial<CreatePersonInput> = {}): CreatePersonInput {
  return {
    role: "resident",
    fullName: "Jane Resident",
    email: "jane@example.com",
    password: "SuperSecret1",
    phone: "",
    houseId: "some-house-id",
    ...overrides,
  };
}

describe("validateCreatePersonInput", () => {
  test("a fully valid resident has no errors", () => {
    expect(validateCreatePersonInput(input())).toEqual([]);
  });

  test("a fully valid guard needs no house", () => {
    expect(validateCreatePersonInput(input({ role: "guard", houseId: null }))).toEqual([]);
  });

  test("requires a name", () => {
    expect(validateCreatePersonInput(input({ fullName: "" }))).toContain("Enter the person's name.");
  });

  test("rejects a malformed email", () => {
    expect(validateCreatePersonInput(input({ email: "not-an-email" }))).toContain(
      "Enter a valid email address.",
    );
  });

  test("requires at least 8 characters of password", () => {
    expect(validateCreatePersonInput(input({ password: "short" }))).toContain(
      "Password must be at least 8 characters.",
    );
  });

  test("requires a house for a resident", () => {
    expect(validateCreatePersonInput(input({ houseId: null }))).toContain("Choose a house.");
  });

  test("does not require a house for a guard", () => {
    expect(validateCreatePersonInput(input({ role: "guard", houseId: null }))).not.toContain("Choose a house.");
  });

  test("rejects an invalid phone number when one is given", () => {
    expect(validateCreatePersonInput(input({ phone: "123" }))).toContain("Enter a valid phone number.");
  });

  test("an empty phone number is fine (it's optional)", () => {
    expect(validateCreatePersonInput(input({ phone: "" }))).toEqual([]);
  });
});
