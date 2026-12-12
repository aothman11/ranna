import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

function secret(): string {
  const s = process.env.APP_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("APP_SECRET must be set (>=16 chars)");
  return "dev-only-secret-change-me";
}
const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

function safeEq(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(pin, salt, 32).toString("hex")}`;
}
export function verifyPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const h = scryptSync(pin, Buffer.from(salt, "hex"), 32);
  const s = Buffer.from(hash, "hex");
  return h.length === s.length && timingSafeEqual(h, s);
}

/** Signed token: base64url(JSON payload).signature */
export function makeToken(payload: object): string {
  const body = b64(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}
export function readToken<T>(token: string): T | null {
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEq(sig, sign(body))) return null;
  try { return JSON.parse(Buffer.from(body, "base64url").toString()) as T; } catch { return null; }
}

export const SESSION_COOKIE = "ranna_staff";
export const SESSION_MAX_AGE = 12 * 3600;
export function makeSession(cafeId: string) {
  return makeToken({ c: cafeId, exp: Date.now() + SESSION_MAX_AGE * 1000 });
}
export function checkSession(cookie: string | undefined, cafeId: string): boolean {
  if (!cookie) return false;
  const p = readToken<{ c: string; exp: number }>(cookie);
  return !!p && p.c === cafeId && p.exp > Date.now();
}

// Tiny in-memory PIN throttle (per instance; adequate for MVP, not a distributed limiter).
const fails = new Map<string, { n: number; until: number }>();
export function throttled(key: string) { const f = fails.get(key); return !!f && f.until > Date.now(); }
export function recordFail(key: string) {
  const f = fails.get(key) ?? { n: 0, until: 0 };
  f.n += 1; if (f.n >= 5) { f.until = Date.now() + 60_000; f.n = 0; }
  fails.set(key, f);
}
export function clearFails(key: string) { fails.delete(key); }

// ---- Platform owner (super-admin) ----
export const OWNER_COOKIE = "ranna_owner";
export const OWNER_MAX_AGE = 8 * 3600;
/** Owner console is OFF unless OWNER_PASSWORD (>=12 chars) is set. */
export function ownerEnabled() { return (process.env.OWNER_PASSWORD ?? "").length >= 12; }
export function ownerPasswordOk(pw: string): boolean {
  if (!ownerEnabled()) return false;
  return safeEq(sign(`pw:${pw}`), sign(`pw:${process.env.OWNER_PASSWORD}`));
}
export const makeOwnerSession = () => makeToken({ owner: true, exp: Date.now() + OWNER_MAX_AGE * 1000 });
export function checkOwnerSession(cookie: string | undefined): boolean {
  if (!cookie || !ownerEnabled()) return false;
  const p = readToken<{ owner?: boolean; exp: number }>(cookie);
  return !!p && p.owner === true && p.exp > Date.now();
}
