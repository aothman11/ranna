"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/Footer";

export default function Page({ params }: { params: Promise<{ cafe: string }> }) {
  const { cafe } = use(params);
  const [n, setN] = useState(""); const [err, setErr] = useState(""); const router = useRouter();
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch(`/api/c/${cafe}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number: n }) });
    if (r.ok) router.push(`/o/${(await r.json()).token}`);
    else setErr(r.status === 429 ? "محاولات كثيرة، انتظر دقيقة" : "لم نجد هذا الرقم اليوم. تأكد من الرقم أو اسأل الكاشير.");
  }
  return (
    <main className="flex min-h-dvh flex-col"><form onSubmit={go} className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-extrabold">أدخل رقم طلبك</h1>
      <input inputMode="numeric" pattern="[0-9]*" value={n} onChange={(e) => { setN(e.target.value); setErr(""); }} className="w-48 rounded-2xl border-2 border-line bg-card p-4 text-center text-4xl" dir="ltr" aria-label="رقم الطلب" />
      <p role="alert" className="min-h-6 text-warn">{err}</p>
      <button className="btn w-48" disabled={!n}>تتبّع</button>
    </form><Footer /></main>
  );
}
