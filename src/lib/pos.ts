import { bearerKey, posKeyOk } from "./auth";
import { json } from "./staff";
import { getStore, type Cafe } from "./store";
import { clientIp, clearFailures, isLocked, recordFailure, type Rule } from "./throttle";

/** Authenticate a POS call for a cafe slug. Wrong key, unknown cafe and cafe-without-key all look identical (401). */
export async function posAuth(req: Request, slug: string): Promise<{ cafe: Cafe } | { res: Response }> {
  const rules: Rule[] = [{ key: `pos-ip:${clientIp(req)}`, max: 20, lockSec: 900 }, { key: `pos:${slug}`, max: 100, lockSec: 900 }];
  if (await isLocked(rules)) return { res: json({ error: "too_many_attempts" }, 429) };
  const cafe = await getStore().getCafeBySlug(slug);
  if (!cafe || !posKeyOk(bearerKey(req), cafe.pos_key_hash)) { await recordFailure(rules); return { res: json({ error: "unauthorized" }, 401) }; }
  await clearFailures(rules.slice(0, 1));
  if (cafe.settings?.paused) return { res: json({ error: "paused" }, 403) };
  return { cafe };
}
