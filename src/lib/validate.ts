export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])$/;
/** Login accepts legacy 4-digit PINs up to 6 digits; NEW or CHANGED PINs must be exactly 6 digits. */
export const LOGIN_PIN_RE = /^\d{4,6}$/;
export const NEW_PIN_RE = /^\d{6}$/;
export const isSlug = (s: unknown): s is string => typeof s === "string" && SLUG_RE.test(s);
export const isLoginPin = (s: unknown): s is string => typeof s === "string" && LOGIN_PIN_RE.test(s);
export const isNewPin = (s: unknown): s is string => typeof s === "string" && NEW_PIN_RE.test(s);
export const cleanName = (s: unknown): string | null => (typeof s === "string" && s.trim().length >= 1 && s.trim().length <= 60 ? s.trim() : null);
