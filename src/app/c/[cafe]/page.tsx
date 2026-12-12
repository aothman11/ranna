"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/Footer";
import LangToggle from "@/components/LangToggle";
import { Mark } from "@/components/Art";
import { useLang } from "@/components/LangProvider";

export default function Page({ params }: { params: Promise<{ cafe: string }> }) {
  const { cafe } = use(params); const { t } = useLang();
  const [n, setN] = useState(""); const [err, setErr] = useState(""); const router = useRouter();
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch(`/api/c/${cafe}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number: n }) });
    if (r.ok) router.push(`/o/${(await r.json()).token}`);
    else setErr(r.status === 429 ? t.tooMany : t.numberNotFound);
  }
  return (
    <main className="world relative flex min-h-dvh flex-col"><LangToggle className="absolute end-3 top-3" />
      <form onSubmit={go} className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="float"><Mark className="size-20" /></div>
        <h1 className="font-display fade-up text-3xl font-bold">{t.enterNumber}</h1>
        <input inputMode="numeric" pattern="[0-9]*" value={n} onChange={(e) => { setN(e.target.value); setErr(""); }} className="fade-up-2 w-48 rounded-2xl border-2 border-line bg-card p-4 text-center font-display text-4xl shadow-sm" dir="ltr" aria-label={t.enterNumber} />
        <p role="alert" className="min-h-6 font-bold text-warn">{err}</p>
        <button className="btn w-48" disabled={!n}>{t.track}</button>
      </form><Footer /></main>
  );
}
