export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])$/;
export const PIN_RE = /^\d{4}$/;
export const isSlug = (s: unknown): s is string => typeof s === "string" && SLUG_RE.test(s);
export const isPin = (s: unknown): s is string => typeof s === "string" && PIN_RE.test(s);
export const cleanName = (s: unknown): string | null => (typeof s === "string" && s.trim().length >= 1 && s.trim().length <= 60 ? s.trim() : null);
