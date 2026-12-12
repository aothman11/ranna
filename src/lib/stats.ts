import { TIMEZONE } from "./config";
import type { StatRow } from "./store";

export interface Stats {
  total: number; completed: number; avgPrepMin: number | null; medianPrepMin: number | null;
  latePct: number | null; adoptionPct: number | null;
  byHour: number[]; peakHour: number | null;
  byDay: { date: string; orders: number; avgPrepMin: number | null }[];
}
const hourOf = (iso: string, tz: string) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(iso)));
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const prep = (r: StatRow) => (new Date(r.ready_at!).getTime() - new Date(r.created_at).getTime()) / 60000;
const r1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

export function computeStats(rows: StatRow[], warnMin: number, tz = TIMEZONE): Stats {
  const live = rows.filter((r) => r.status !== "cancelled");
  const done = live.filter((r) => r.ready_at);
  const preps = done.map(prep);
  const byHour = Array<number>(24).fill(0);
  live.forEach((r) => { byHour[hourOf(r.created_at, tz)]++; });
  const max = Math.max(...byHour);
  const days = new Map<string, StatRow[]>();
  live.forEach((r) => days.set(r.business_date, [...(days.get(r.business_date) ?? []), r]));
  return {
    total: live.length, completed: done.length,
    avgPrepMin: r1(avg(preps)), medianPrepMin: r1(median(preps)),
    latePct: preps.length ? Math.round((preps.filter((p) => p > warnMin).length / preps.length) * 100) : null,
    adoptionPct: live.length ? Math.round((live.filter((r) => r.scanned_at).length / live.length) * 100) : null,
    byHour, peakHour: max > 0 ? byHour.indexOf(max) : null,
    byDay: [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, rs]) => ({ date, orders: rs.length, avgPrepMin: r1(avg(rs.filter((r) => r.ready_at).map(prep))) })),
  };
}
