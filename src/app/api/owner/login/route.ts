import { cookies } from "next/headers";
import { makeOwnerSession, ownerEnabled, ownerPasswordOk, OWNER_COOKIE, OWNER_MAX_AGE } from "@/lib/auth";
import { clearFailures, clientIp, isLocked, ownerRules, recordFailure } from "@/lib/throttle";
import { json } from "@/lib/staff";

export async function POST(req: Request) {
  if (!ownerEnabled()) return json({ error: "disabled" }, 503);
  const rules = ownerRules(clientIp(req));
  if (await isLocked(rules)) return json({ error: "too_many_attempts" }, 429);
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !ownerPasswordOk(password)) { await recordFailure(rules); return json({ error: "bad_password" }, 401); }
  await clearFailures(rules.slice(0, 1));
  (await cookies()).set(OWNER_COOKIE, makeOwnerSession(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: OWNER_MAX_AGE });
  return json({ ok: true });
}
