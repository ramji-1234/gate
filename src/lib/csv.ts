// Spreadsheet apps (Excel, Sheets) run a cell starting with =, +, - or @
// as a formula when the CSV is opened - including when that marker comes
// right after leading whitespace or a control character, which some
// import paths strip before evaluating the cell. A leading single quote
// keeps the visible text the same while stopping that - the standard
// mitigation for CSV/formula injection.
function neutralizeFormula(text: string): string {
  return /^[\s\x00-\x1f]*[=+\-@]/.test(text) ? `'${text}` : text;
}

// A small, dependency-free CSV writer. Quotes a value whenever it
// contains a comma, quote, or newline, doubling any quotes inside it,
// which is the standard CSV escaping rule. A bare carriage return (with
// no following \n) needs the same quoting - some spreadsheet apps treat
// it as its own row separator too, so an unquoted one would let text
// after it start a new "cell" that gets evaluated as a fresh formula.
function escapeCsvValue(value: unknown): string {
  const text = value === null || value === undefined ? "" : neutralizeFormula(String(value));
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvValue).join(","));
  return lines.join("\r\n");
}
