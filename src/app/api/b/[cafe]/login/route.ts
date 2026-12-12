import { cookies } from "next/headers";
import { makeSession, SESSION_COOKIE, SESSION_MAX_AGE, verifyPin } from "@/lib/auth";
import { clearFailures, clientIp, isLocked, recordFailure, staffRules } from "@/lib/throttle";
import { getStore } from "@/lib/store";
import { json } from "@/lib/staff";
import { isLoginPin } from "@/lib/validate";

export async function POST(req: Request, { params }: { params: Promise<{ cafe: string }> }) {
  const { cafe: slug } = await params;
  const { pin } = await req.json().catch(() => ({ pin: "" }));
  const rules = staffRules(slug, clientIp(req));
  if (await isLocked(rules)) return json({ error: "too_many_attempts" }, 429);
  const cafe = await getStore().getCafeBySlug(slug);
  if (cafe?.settings?.paused) return json({ error: "paused" }, 403);
  if (!cafe || typeof pin !== "string" || !isLoginPin(pin) || !verifyPin(pin, cafe.staff_pin_hash)) {
    await recordFailure(rules);
    return json({ error: "bad_pin" }, 401);
  }
  await clearFailures(rules.slice(0, 1));
  (await cookies()).set(SESSION_COOKIE, makeSession(cafe.id, cafe.staff_pin_hash), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_MAX_AGE });
  return json({ ok: true });
}
