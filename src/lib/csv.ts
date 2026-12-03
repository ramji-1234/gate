// Spreadsheet apps (Excel, Sheets) run a cell starting with =, +, - or @
// as a formula when the CSV is opened. A leading single quote keeps the
// visible text the same while stopping that - the standard mitigation
// for CSV/formula injection.
function neutralizeFormula(text: string): string {
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

// A small, dependency-free CSV writer. Quotes a value whenever it
// contains a comma, quote, or newline, doubling any quotes inside it,
// which is the standard CSV escaping rule.
function escapeCsvValue(value: unknown): string {
  const text = value === null || value === undefined ? "" : neutralizeFormula(String(value));
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvValue).join(","));
  return lines.join("\r\n");
}
