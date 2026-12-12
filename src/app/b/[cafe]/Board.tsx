"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { useNow } from "@/lib/useNow";
import { BRAND } from "@/lib/config";
import { canUndo, waitMinutes, type Order } from "@/lib/status";

type O = Order & { token: string };
type Data = { cafe: { name: string; warn: number }; now: string; orders: O[] };

export default function Board({ slug }: { slug: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [offset, setOffset] = useState(0);
  const [shown, setShown] = useState<{ o: O; qr: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const now = useNow();

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/b/${slug}/orders`, { cache: "no-store" });
      if (r.status === 401) { setAuthed(false); return; }
      if (r.ok) { const d: Data = await r.json(); setOffset(new Date(d.now).getTime() - Date.now()); setData(d); setAuthed(true); }
    } catch {}
  }, [slug]);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);

  async function act(id: string, action: string) {
    setData((d) => d && action !== "undo" ? { ...d, orders: d.orders.map((o) => o.id === id ? { ...o, status: action === "ready" ? "ready" : "delivered", prev_status: o.status, last_action_at: new Date().toISOString() } as O : o).filter((o) => o.status !== "delivered" || action !== "delivered" ? true : false) } : d);
    await fetch(`/api/b/${slug}/orders/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    load();
  }
  async function newOrder() {
    if (busy) return; setBusy(true);
    try {
      const r = await fetch(`/api/b/${slug}/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (r.ok) { const o: O = await r.json(); setShown({ o, qr: await QRCode.toDataURL(`${location.origin}/o/${o.token}`, { margin: 1, width: 640 }) }); load(); }
    } finally { setBusy(false); }
  }

  if (authed === null) return <main className="grid min-h-dvh place-items-center text-muted">…</main>;
  if (!authed) return <Login slug={slug} onDone={load} />;
  if (!data) return null;

  const t = now + offset;
  const prep = data.orders.filter((o) => o.status === "preparing");
  const ready = data.orders.filter((o) => o.status === "ready");

  return (
    <main className="flex min-h-dvh flex-col p-3 md:p-5">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">{BRAND.name}</h1>
        <div className="flex items-center gap-3"><a className="px-3 py-3 font-bold underline" href={`/admin/stats/${slug}`}>الإحصائيات</a><button className="btn min-w-48" disabled={busy} onClick={newOrder}>＋ طلب جديد</button></div>
      </header>
      <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-2">
        <Column title="قيد التحضير" count={prep.length}>
          {prep.map((o) => <Card key={o.id} o={o} t={t} warn={data.cafe.warn} label="جاهز ✓" onMain={() => act(o.id, "ready")} onUndo={() => act(o.id, "undo")} onCancel={() => act(o.id, "cancel")} />)}
        </Column>
        <Column title="جاهزة" count={ready.length}>
          {ready.map((o) => <Card key={o.id} o={o} t={t} warn={999} label="تم التسليم" onMain={() => act(o.id, "delivered")} onUndo={() => act(o.id, "undo")} />)}
        </Column>
      </div>
      {shown && (
        <div className="fixed inset-0 z-10 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center text-black">
            <p className="text-6xl font-extrabold" dir="ltr">#{shown.o.receipt_number}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shown.qr} alt={`رمز QR للطلب ${shown.o.receipt_number}`} className="mx-auto my-3 w-full max-w-72" />
            <p className="mb-3 text-sm">يمسحه العميل لتتبّع طلبه</p>
            <button className="btn w-full" onClick={() => setShown(null)}>تم</button>
          </div>
        </div>
      )}
    </main>
  );
}

function Column({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return <section className="rounded-3xl border-2 border-line p-3"><h2 className="mb-3 text-lg font-bold">{title} <span className="text-muted">({count})</span></h2><div className="flex flex-col gap-3">{children}</div></section>;
}

function Card({ o, t, warn, label, onMain, onUndo, onCancel }: { o: O; t: number; warn: number; label: string; onMain: () => void; onUndo: () => void; onCancel?: () => void }) {
  const mins = waitMinutes(o.created_at, new Date(t));
  const late = mins >= warn;
  const undo = canUndo(o, new Date(t));
  return (
    <div className={`rounded-2xl bg-card p-3 shadow-sm ${late ? "border-2 border-warn" : "border border-line"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-4xl font-extrabold" dir="ltr">#{o.receipt_number}</span>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${late ? "bg-warn text-white" : "bg-line"}`}>{late ? "⚠ " : ""}{mins} د</span>
      </div>
      {o.customer_name && <p className="mb-2 text-muted">{o.customer_name}</p>}
      <div className="flex gap-2">
        <button className="btn flex-1" onClick={onMain}>{label}</button>
        {undo && <button className="btn btn-ghost" onClick={onUndo}>تراجع</button>}
        {!undo && onCancel && <button className="btn btn-ghost" aria-label="إلغاء الطلب" onClick={() => confirm("إلغاء الطلب؟") && onCancel()}>✕</button>}
      </div>
    </div>
  );
}

function Login({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [pin, setPin] = useState(""); const [err, setErr] = useState("");
  async function submit(p: string) {
    const r = await fetch(`/api/b/${slug}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: p }) });
    if (r.ok) onDone(); else { setErr(r.status === 429 ? "محاولات كثيرة، انتظر دقيقة" : "الرمز غير صحيح"); setPin(""); }
  }
  function press(d: string) { if (pin.length >= 4) return; const p = pin + d; setPin(p); setErr(""); if (p.length === 4) submit(p); }
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-xs text-center">
        <h1 className="mb-4 text-2xl font-extrabold">رمز الموظف</h1>
        <p className="mb-4 text-4xl tracking-[0.5em]" dir="ltr" aria-live="polite">{"●".repeat(pin.length)}{"○".repeat(4 - pin.length)}</p>
        <p className="mb-2 min-h-6 text-warn" role="alert">{err}</p>
        <div className="grid grid-cols-3 gap-3" dir="ltr">
          {["1","2","3","4","5","6","7","8","9","⌫","0"].map((d) => <button key={d} className="btn btn-ghost text-2xl" onClick={() => d === "⌫" ? setPin(pin.slice(0, -1)) : press(d)}>{d}</button>)}
        </div>
      </div>
    </main>
  );
}
