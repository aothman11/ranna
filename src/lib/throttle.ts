import { getStore } from "./store";
import { MemoryThrottle } from "./throttleMemory";

export interface Rule { key: string; max: number; lockSec: number }
const mem = new MemoryThrottle(); // fallback only (e.g. migration 0004 not run yet)

/** Locked if ANY rule is locked. Failures are counted per rule. DB-backed so all serverless instances share it. */
export async function isLocked(rules: Rule[]): Promise<boolean> {
  for (const r of rules) {
    try { if (await getStore().throttleLocked(r.key)) return true; } catch { if (mem.locked(r.key)) return true; }
  }
  return false;
}
export async function recordFailure(rules: Rule[]) {
  for (const r of rules) { try { await getStore().throttleFail(r.key, r.max, r.lockSec); } catch { mem.fail(r.key, r.max, r.lockSec); } }
}
export async function clearFailures(rules: Rule[]) {
  for (const r of rules) { try { await getStore().throttleClear(r.key); } catch { mem.clear(r.key); } }
}
export const clientIp = (req: Request) => req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

/** Staff PIN: 5 wrong tries per IP, and 20 per cafe across ALL IPs, each locking for 15 minutes. */
export const staffRules = (slug: string, ip: string): Rule[] => [
  { key: `ip:${slug}:${ip}`, max: 5, lockSec: 900 },
  { key: `cafe:${slug}`, max: 20, lockSec: 900 },
];
export const ownerRules = (ip: string): Rule[] => [{ key: `owner-ip:${ip}`, max: 5, lockSec: 900 }, { key: "owner", max: 20, lockSec: 900 }];
export const customerRules = (slug: string, ip: string): Rule[] => [{ key: `c:${slug}:${ip}`, max: 20, lockSec: 300 }];
