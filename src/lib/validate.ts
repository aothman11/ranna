export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])$/;
/** Login accepts legacy 4-digit PINs up to 6 digits; NEW or CHANGED PINs must be exactly 6 digits. */
export const LOGIN_PIN_RE = /^\d{4,6}$/;
export const NEW_PIN_RE = /^\d{6}$/;
export const isSlug = (s: unknown): s is string => typeof s === "string" && SLUG_RE.test(s);
export const isLoginPin = (s: unknown): s is string => typeof s === "string" && LOGIN_PIN_RE.test(s);
export const isNewPin = (s: unknown): s is string => typeof s === "string" && NEW_PIN_RE.test(s);
export const cleanName = (s: unknown): string | null => (typeof s === "string" && s.trim().length >= 1 && s.trim().length <= 60 ? s.trim() : null);

/** POS receipt numbers: positive integer that fits a Postgres int4. Accepts a number or a digit string; undefined = not provided. */
export function parseReceipt(v: unknown): number | undefined | null {
  if (v === undefined || v === null || v === "") return undefined;
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d{1,10}$/.test(v.trim()) ? Number(v.trim()) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 2_147_483_647 ? n : null; // null = invalid
}
export const cleanFirstName = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, 20) : null);
