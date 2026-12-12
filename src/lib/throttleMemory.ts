/** In-memory attempt counter. Used for local dev and as a fallback if the DB table is missing. Mirrors the SQL in 0004. */
export class MemoryThrottle {
  private m = new Map<string, { fails: number; last: number; until: number }>();
  constructor(private now: () => number = Date.now) {}
  locked(key: string) { const e = this.m.get(key); return !!e && e.until > this.now(); }
  fail(key: string, max: number, lockSec: number) {
    const t = this.now(); const e = this.m.get(key) ?? { fails: 0, last: 0, until: 0 };
    if (t - e.last > lockSec * 1000) e.fails = 0; // counts decay after one lock window
    e.fails += 1; e.last = t;
    if (e.fails >= max) e.until = t + lockSec * 1000;
    this.m.set(key, e);
  }
  clear(key: string) { this.m.delete(key); }
}
