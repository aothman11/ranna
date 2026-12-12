import { cookies } from "next/headers";
import { clearFails, makeSession, recordFail, SESSION_COOKIE, SESSION_MAX_AGE, throttled, verifyPin } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { json } from "@/lib/staff";

export async function POST(req: Request, { params }: { params: Promise<{ cafe: string }> }) {
  const { cafe: slug } = await params;
  const { pin } = await req.json().catch(() => ({ pin: "" }));
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `${slug}:${ip}`;
  if (throttled(key)) return json({ error: "too_many_attempts" }, 429);
  const cafe = await getStore().getCafeBySlug(slug);
  if (!cafe || typeof pin !== "string" || !/^\d{4}$/.test(pin) || !verifyPin(pin, cafe.staff_pin_hash)) {
    recordFail(key);
    return json({ error: "bad_pin" }, 401);
  }
  clearFails(key);
  (await cookies()).set(SESSION_COOKIE, makeSession(cafe.id), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_MAX_AGE });
  return json({ ok: true });
}
