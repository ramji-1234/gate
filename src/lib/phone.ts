// A visitor's WhatsApp number does not have to be a Zimbabwe number (a
// relative visiting from South Africa or the UK might use their home
// number on WhatsApp), so this accepts any international number. It still
// understands the local Zimbabwe shorthand, "07X XXX XXXX", since that is
// how most people will type a local visitor's number.
// Always returns the number in international format, e.g. "+263771234567"
// or "+27821234567".
export function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[^\d+]/g, "");

  const local = cleaned.match(/^0(7\d{8})$/);
  if (local) return `+263${local[1]}`;

  const zimNoPlus = cleaned.match(/^263(7\d{8})$/);
  if (zimNoPlus) return `+263${zimNoPlus[1]}`;

  // Any other country: a leading + and a plausible number of digits
  // (E.164 allows up to 15 digits total, including the country code).
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;

  return null;
}
