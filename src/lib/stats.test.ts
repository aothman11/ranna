import { describe, expect, it } from "vitest";
import { computeStats } from "./stats";

const row = (day: string, hhmm: string, prepMin: number | null, scanned = true, status = "delivered") => {
  const created = new Date(`${day}T${hhmm}:00Z`); // Riyadh = UTC+3
  return { business_date: day, created_at: created.toISOString(), scanned_at: scanned ? created.toISOString() : null, ready_at: prepMin === null ? null : new Date(created.getTime() + prepMin * 60000).toISOString(), status };
};
describe("computeStats", () => {
  const rows = [row("2026-01-01", "06:00", 4), row("2026-01-01", "06:30", 10), row("2026-01-02", "09:00", 6, false), row("2026-01-02", "09:10", null, true, "cancelled")];
  const s = computeStats(rows, 8, "Asia/Riyadh");
  it("excludes cancelled orders", () => expect(s.total).toBe(3));
  it("avg/median prep and late %", () => { expect(s.avgPrepMin).toBe(6.7); expect(s.medianPrepMin).toBe(6); expect(s.latePct).toBe(33); });
  it("tracker adoption %", () => expect(s.adoptionPct).toBe(67));
  it("buckets hours in the cafe timezone (UTC+3)", () => { expect(s.byHour[9]).toBe(2); expect(s.byHour[12]).toBe(1); expect(s.peakHour).toBe(9); });
  it("groups by day", () => expect(s.byDay).toEqual([{ date: "2026-01-01", orders: 2, avgPrepMin: 7 }, { date: "2026-01-02", orders: 1, avgPrepMin: 6 }]));
  it("handles empty input", () => { const e = computeStats([], 8); expect(e.total).toBe(0); expect(e.avgPrepMin).toBeNull(); expect(e.peakHour).toBeNull(); });
});
