import Link from "next/link";
import { BRAND, DEFAULT_WAIT_WARN_MIN } from "@/lib/config";
import { staffCafe } from "@/lib/staff";
import { businessDate, getStore, STATS_RETENTION_DAYS } from "@/lib/store";
import { computeStats } from "@/lib/stats";

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;
const mins = (n: number | null) => (n === null ? "—" : `${n} د`);

export default async function Page({ params, searchParams }: { params: Promise<{ cafe: string }>; searchParams: Promise<{ days?: string }> }) {
  const { cafe: slug } = await params;
  const cafe = await staffCafe(slug);
  if (!cafe) return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div><p className="mb-4 text-lg">سجّل الدخول برمز الموظف أولًا.</p><Link className="btn inline-grid place-items-center" href={`/b/${slug}`}>تسجيل الدخول</Link></div>
    </main>
  );
  const days = [1, 7, 30].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 7;
  const since = businessDate(new Date(Date.now() - (days - 1) * 86400_000));
  const warn = cafe.settings.wait_warn_min ?? DEFAULT_WAIT_WARN_MIN;
  const s = computeStats(await getStore().statRows(cafe.id, since), warn);
  const maxH = Math.max(1, ...s.byHour);
  const maxD = Math.max(1, ...s.byDay.map((d) => d.orders));
  const kpis: [string, string][] = [
    ["الطلبات", String(s.total)], ["متوسط وقت التحضير", mins(s.avgPrepMin)], ["الوسيط", mins(s.medianPrepMin)],
    [`تجاوزت ${warn} د`, s.latePct === null ? "—" : `${s.latePct}%`], ["استخدام التتبّع", s.adoptionPct === null ? "—" : `${s.adoptionPct}%`], ["ساعة الذروة", s.peakHour === null ? "—" : fmtHour(s.peakHour)],
  ];
  return (
    <main className="mx-auto max-w-3xl p-4 md:p-6">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">{BRAND.name} · الإحصائيات</h1>
        <nav className="flex gap-2" aria-label="الفترة">
          {[[1, "اليوم"], [7, "٧ أيام"], [30, "٣٠ يومًا"]].map(([d, l]) => (
            <Link key={d} href={`?days=${d}`} aria-current={d === days} className={`rounded-full border-2 px-4 py-2 font-bold ${d === days ? "border-accent bg-accent text-accent-fg" : "border-line"}`}>{l}</Link>
          ))}
        </nav>
      </header>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpis.map(([l, v]) => <div key={l} className="rounded-2xl border border-line bg-card p-4"><p className="text-sm text-muted">{l}</p><p className="text-3xl font-extrabold tabular-nums">{v}</p></div>)}
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">الطلبات حسب الساعة</h2>
        <ol className="flex h-40 items-end gap-1" dir="ltr">
          {s.byHour.map((n, h) => (
            <li key={h} className="flex flex-1 flex-col items-center justify-end" title={`${fmtHour(h)}: ${n}`}>
              <span className="text-[10px] tabular-nums">{n || ""}</span>
              <span className={`w-full rounded-t ${h === s.peakHour ? "bg-accent" : "bg-line"}`} style={{ height: `${(n / maxH) * 100}%`, minHeight: n ? 2 : 0 }} />
              <span className="mt-1 text-[10px] text-muted">{h % 3 === 0 ? h : ""}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">حسب اليوم</h2>
        {s.byDay.length === 0 ? <p className="text-muted">لا توجد بيانات بعد.</p> : (
          <table className="w-full text-start">
            <thead><tr className="text-sm text-muted"><th className="text-start">اليوم</th><th className="text-start">الطلبات</th><th className="text-start">متوسط التحضير</th></tr></thead>
            <tbody>{s.byDay.map((d) => (
              <tr key={d.date} className="border-t border-line"><td className="py-2 tabular-nums" dir="ltr">{d.date}</td>
                <td><span className="inline-block h-3 rounded bg-accent align-middle" style={{ width: `${(d.orders / maxD) * 80}px` }} /> <span className="tabular-nums">{d.orders}</span></td>
                <td className="tabular-nums">{mins(d.avgPrepMin)}</td></tr>))}</tbody>
          </table>)}
      </section>
      <p className="mt-4 text-sm text-muted">وقت التحضير = من إنشاء الطلب حتى الضغط على «جاهز». الأوقات بتوقيت الرياض. تُحفظ الأرقام فقط (بدون أسماء) لمدة {STATS_RETENTION_DAYS} يومًا.</p>
    </main>
  );
}
