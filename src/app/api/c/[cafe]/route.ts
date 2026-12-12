import { makeToken, recordFail, throttled } from "@/lib/auth";
import { businessDate, getStore } from "@/lib/store";
import { json } from "@/lib/staff";

// Optional fallback: customer types the receipt number. Reveals only status, rate-limited per IP.
export async function POST(req: Request, { params }: { params: Promise<{ cafe: string }> }) {
  const { cafe: slug } = await params;
  const { number } = await req.json().catch(() => ({}));
  const n = Number(number);
  const key = `c:${slug}:${req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local"}`;
  if (throttled(key)) return json({ error: "too_many_attempts" }, 429);
  const store = getStore();
  const cafe = await store.getCafeBySlug(slug);
  const o = cafe && Number.isInteger(n) && n > 0 ? await store.findByNumber(cafe.id, businessDate(), n) : null;
  if (!o) { recordFail(key); return json({ error: "not_found" }, 404); }
  return json({ token: makeToken({ o: o.id, d: o.business_date }) });
}
