import { describe, expect, test } from "vitest";
import { toCsv } from "@/lib/csv";

describe("toCsv", () => {
  test("builds a simple CSV with headers", () => {
    expect(toCsv(["name", "age"], [["John", 30]])).toBe("name,age\r\nJohn,30");
  });

  test("quotes a value containing a comma", () => {
    expect(toCsv(["name"], [["Banda, John"]])).toBe('name\r\n"Banda, John"');
  });

  test("quotes a value containing a quote, and doubles the quote", () => {
    expect(toCsv(["note"], [['He said "hi"']])).toBe('note\r\n"He said ""hi"""');
  });

  test("quotes a value containing a newline", () => {
    expect(toCsv(["note"], [["line one\nline two"]])).toBe('note\r\n"line one\nline two"');
  });

  test("turns null and undefined into an empty cell", () => {
    expect(toCsv(["a", "b"], [[null, undefined]])).toBe("a,b\r\n,");
  });

  test("handles multiple rows", () => {
    expect(
      toCsv(
        ["code", "result"],
        [
          ["111111", "allowed"],
          ["222222", "denied"],
        ],
      ),
    ).toBe("code,result\r\n111111,allowed\r\n222222,denied");
  });
});
