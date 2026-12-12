import Link from "next/link";
import { DEFAULT_WAIT_WARN_MIN } from "@/lib/config";
import { getT } from "@/lib/lang";
import LangToggle from "@/components/LangToggle";
import { staffCafe } from "@/lib/staff";
import { businessDate, getStore, STATS_RETENTION_DAYS } from "@/lib/store";
import { computeStats } from "@/lib/stats";

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

export default async function Page({ params, searchParams }: { params: Promise<{ cafe: string }>; searchParams: Promise<{ days?: string }> }) {
  const { cafe: slug } = await params;
  const { t } = await getT();
  const mins = (n: number | null) => (n === null ? "—" : t.min(n));
  const cafe = await staffCafe(slug);
  if (!cafe) return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div><p className="mb-4 text-lg">{t.signInFirst}</p><Link className="btn inline-grid place-items-center" href={`/b/${slug}`}>{t.signIn}</Link></div>
    </main>
  );
  const days = [1, 7, 30].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 7;
  const since = businessDate(new Date(Date.now() - (days - 1) * 86400_000));
  const warn = cafe.settings.wait_warn_min ?? DEFAULT_WAIT_WARN_MIN;
  const s = computeStats(await getStore().statRows(cafe.id, since), warn);
  const maxH = Math.max(1, ...s.byHour);
  const maxD = Math.max(1, ...s.byDay.map((d) => d.orders));
  const kpis: [string, string][] = [
    [t.kOrders, String(s.total)], [t.kAvg, mins(s.avgPrepMin)], [t.kMedian, mins(s.medianPrepMin)],
    [t.kLate(warn), s.latePct === null ? "—" : `${s.latePct}%`], [t.kAdoption, s.adoptionPct === null ? "—" : `${s.adoptionPct}%`], [t.kPeak, s.peakHour === null ? "—" : fmtHour(s.peakHour)],
  ];
  return (
    <main className="mx-auto max-w-3xl p-4 md:p-6"><div className="sadu-edge fixed inset-x-0 top-0 z-10" aria-hidden="true" />
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.brand} · {t.statsTitle}</h1>
        <nav className="flex items-center gap-2" aria-label={t.period}><LangToggle />
          {[[1, t.today], [7, t.d7], [30, t.d30]].map(([d, l]) => (
            <Link key={d} href={`?days=${d}`} aria-current={d === days} className={`rounded-full border-2 px-4 py-2 font-bold ${d === days ? "border-accent bg-accent text-accent-fg" : "border-line"}`}>{l}</Link>
          ))}
        </nav>
      </header>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpis.map(([l, v]) => <div key={l} className="rounded-2xl border border-line bg-card p-4"><p className="text-sm text-muted">{l}</p><p className="text-3xl font-bold tabular-nums">{v}</p></div>)}
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">{t.byHour}</h2>
        <ol className="flex h-40 items-end gap-1" dir="ltr">
          {s.byHour.map((n, h) => (
            <li key={h} className="flex h-full flex-1 flex-col items-center justify-end" title={`${fmtHour(h)}: ${n}`}>
              <span className="text-[10px] tabular-nums">{n || ""}</span>
              <span className={`w-full rounded-t ${h === s.peakHour ? "bg-accent" : "bg-[color-mix(in_srgb,var(--accent)_35%,transparent)]"}`} style={{ height: `${(n / maxH) * 75}%`, minHeight: n ? 4 : 0 }} />
              <span className="mt-1 text-[10px] text-muted">{h % 3 === 0 ? h : ""}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">{t.byDay}</h2>
        {s.byDay.length === 0 ? <p className="text-muted">{t.noData}</p> : (
          <table className="w-full text-start">
            <thead><tr className="text-sm text-muted"><th className="text-start">{t.colDay}</th><th className="text-start">{t.colOrders}</th><th className="text-start">{t.colAvg}</th></tr></thead>
            <tbody>{s.byDay.map((d) => (
              <tr key={d.date} className="border-t border-line"><td className="py-2 tabular-nums" dir="ltr">{d.date}</td>
                <td><span className="inline-block h-3 rounded bg-accent align-middle" style={{ width: `${(d.orders / maxD) * 80}px` }} /> <span className="tabular-nums">{d.orders}</span></td>
                <td className="tabular-nums">{mins(d.avgPrepMin)}</td></tr>))}</tbody>
          </table>)}
      </section>
      <p className="mt-4 text-sm text-muted">{t.statsNote(STATS_RETENTION_DAYS)}</p>
    </main>
  );
}
