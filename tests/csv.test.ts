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

  test("quotes a value containing a bare carriage return", () => {
    expect(toCsv(["note"], [["line one\rline two"]])).toBe('note\r\n"line one\rline two"');
  });

  test("turns null and undefined into an empty cell", () => {
    expect(toCsv(["a", "b"], [[null, undefined]])).toBe("a,b\r\n,");
  });

  test("neutralizes a value that looks like a spreadsheet formula", () => {
    expect(toCsv(["name"], [["=SUM(1,1)"]])).toBe('name\r\n"\'=SUM(1,1)"');
    expect(toCsv(["name"], [["+1234"]])).toBe("name\r\n'+1234");
    expect(toCsv(["name"], [["-1234"]])).toBe("name\r\n'-1234");
    expect(toCsv(["name"], [["@mention"]])).toBe("name\r\n'@mention");
  });

  test("leaves an ordinary value starting with a letter or digit alone", () => {
    expect(toCsv(["name"], [["Tendai Moyo"]])).toBe("name\r\nTendai Moyo");
  });

  test("neutralizes a formula marker that's hidden behind leading whitespace", () => {
    expect(toCsv(["name"], [[" +1234"]])).toBe("name\r\n' +1234");
    expect(toCsv(["name"], [["\t=1+1"]])).toBe("name\r\n'\t=1+1");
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
