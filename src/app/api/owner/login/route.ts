import { cookies } from "next/headers";
import { clearFails, makeOwnerSession, ownerEnabled, ownerPasswordOk, OWNER_COOKIE, OWNER_MAX_AGE, recordFail, throttled } from "@/lib/auth";
import { json } from "@/lib/staff";

export async function POST(req: Request) {
  if (!ownerEnabled()) return json({ error: "disabled" }, 503);
  const key = `owner:${req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local"}`;
  if (throttled(key)) return json({ error: "too_many_attempts" }, 429);
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !ownerPasswordOk(password)) { recordFail(key); return json({ error: "bad_password" }, 401); }
  clearFails(key);
  (await cookies()).set(OWNER_COOKIE, makeOwnerSession(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: OWNER_MAX_AGE });
  return json({ ok: true });
}
