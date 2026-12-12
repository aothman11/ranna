import { hashPin } from "@/lib/auth";
import { json, ownerOk } from "@/lib/staff";
import { businessDate, getStore } from "@/lib/store";
import { computeStats } from "@/lib/stats";
import { cleanName, isNewPin, isSlug } from "@/lib/validate";

export async function GET() {
  if (!(await ownerOk())) return json({ error: "unauthorized" }, 401);
  const store = getStore();
  const today = businessDate(), since = businessDate(new Date(Date.now() - 6 * 86400_000));
  const cafes = await Promise.all((await store.listCafes()).map(async (c) => {
    const rows = await store.statRows(c.id, since);
    const s7 = computeStats(rows, c.settings.wait_warn_min ?? 8);
    return { id: c.id, slug: c.slug, name: c.name, pos_enabled: !!c.pos_key_hash, paused: !!c.settings.paused, warn: c.settings.wait_warn_min ?? 8, today: rows.filter((r) => r.business_date === today && r.status !== "cancelled").length, orders7: s7.total, avgPrepMin: s7.avgPrepMin, adoptionPct: s7.adoptionPct };
  }));
  return json({ cafes }); // never includes PIN hashes
}

export async function POST(req: Request) {
  if (!(await ownerOk())) return json({ error: "unauthorized" }, 401);
  const b = await req.json().catch(() => ({}));
  const name = cleanName(b.name);
  if (!name || !isSlug(b.slug) || !isNewPin(b.pin)) return json({ error: "invalid" }, 400);
  const store = getStore();
  if (await store.getCafeBySlug(b.slug)) return json({ error: "slug_taken" }, 409);
  const c = await store.createCafe({ slug: b.slug, name, staff_pin_hash: hashPin(b.pin) });
  return json({ id: c.id, slug: c.slug, name: c.name }, 201);
}
