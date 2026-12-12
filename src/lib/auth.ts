import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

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
/** A staff session is bound to the PIN hash that created it: changing the PIN invalidates every existing session. */
const pinTag = (pinHash: string) => sign(`pin:${pinHash}`).slice(0, 16);
export function makeSession(cafeId: string, pinHash: string) {
  return makeToken({ c: cafeId, p: pinTag(pinHash), exp: Date.now() + SESSION_MAX_AGE * 1000 });
}
export function checkSession(cookie: string | undefined, cafe: { id: string; staff_pin_hash: string }): boolean {
  if (!cookie) return false;
  const p = readToken<{ c: string; p?: string; exp: number }>(cookie);
  return !!p && p.c === cafe.id && p.exp > Date.now() && typeof p.p === "string" && safeEq(p.p, pinTag(cafe.staff_pin_hash));
}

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

// ---- POS webhook API keys ----
// Keys are 256-bit random, so a plain SHA-256 is enough to store them safely (no salt/slow hash needed). Shown once, never stored in clear.
export const newPosKey = () => `rk_${randomBytes(32).toString("base64url")}`;
export const hashPosKey = (key: string) => createHash("sha256").update(key).digest("hex");
export function posKeyOk(key: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !key) return false;
  const a = Buffer.from(hashPosKey(key)), b = Buffer.from(storedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function bearerKey(req: Request): string {
  const h = req.headers.get("authorization");
  if (h && /^bearer\s+/i.test(h)) return h.replace(/^bearer\s+/i, "").trim();
  return req.headers.get("x-api-key")?.trim() ?? "";
}
