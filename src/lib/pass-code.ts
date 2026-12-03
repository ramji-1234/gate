import { randomInt } from "crypto";

// A random 6-digit code, e.g. "042913". Uniqueness among an estate's
// active passes is enforced by a database constraint, not here: the
// caller retries with a new code if the insert reports a clash.
export function generatePassCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}
