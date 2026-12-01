// Zimbabwe mobile numbers: local "07X XXX XXXX" (10 digits, starts with 0)
// or international "+263 7X XXX XXXX" (starts with +263 or 263). Every
// mobile prefix (071, 073, 077, 078...) starts with 7 right after the
// leading 0 or country code, so that is what we check for.
// Always returns the number in international format, e.g. "+263771234567".
export function normalizeZimPhone(raw: string): string | null {
  const cleaned = raw.replace(/[^\d+]/g, "");

  const local = cleaned.match(/^0(7\d{8})$/);
  if (local) return `+263${local[1]}`;

  const intlPlus = cleaned.match(/^\+263(7\d{8})$/);
  if (intlPlus) return `+263${intlPlus[1]}`;

  const intlNoPlus = cleaned.match(/^263(7\d{8})$/);
  if (intlNoPlus) return `+263${intlNoPlus[1]}`;

  return null;
}
