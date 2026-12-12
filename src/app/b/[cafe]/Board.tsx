"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import LangToggle from "@/components/LangToggle";
import { Cup, Mark } from "@/components/Art";
import { useLang } from "@/components/LangProvider";
import { useNow } from "@/lib/useNow";
import { canUndo, MAX_RINGS, waitMinutes, type Action, type Order } from "@/lib/status";

type O = Order & { token: string };
type Data = { cafe: { name: string; warn: number }; now: string; orders: O[] };
type Tab = "active" | "served" | "cancelled";

export default function Board({ slug }: { slug: string }) {
  const { t } = useLang();
  const [data, setData] = useState<Data | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [offset, setOffset] = useState(0);
  const [shown, setShown] = useState<{ o: O; qr: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("active");
  const [q, setQ] = useState("");
  const now = useNow();

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/b/${slug}/orders`, { cache: "no-store" });
      if (r.status === 401 || r.status >= 500) { setAuthed(false); return; }
      if (r.ok) { const d: Data = await r.json(); setOffset(new Date(d.now).getTime() - Date.now()); setData(d); setAuthed(true); }
    } catch {}
  }, [slug]);
  useEffect(() => { load(); const i = setInterval(load, 3000); return () => clearInterval(i); }, [load]);

  async function act(id: string, action: Action) {
    const iso = new Date().toISOString();
    setData((d) => d && action !== "undo" ? { ...d, orders: d.orders.map((o) => {
      if (o.id !== id) return o;
      if (action === "ready") return { ...o, status: "ready", prev_status: o.status, last_action_at: iso, rings: Math.max(1, o.rings ?? 0) } as O;
      if (action === "delivered") return { ...o, status: "delivered", prev_status: o.status, last_action_at: iso } as O;
      if (action === "cancel") return { ...o, status: "cancelled", prev_status: o.status, last_action_at: iso } as O;
      if (action === "ring") return { ...o, rings: Math.min((o.rings ?? 0) + 1, MAX_RINGS) } as O;
      if (action === "reopen") return { ...o, status: o.status === "delivered" ? "ready" : "preparing", prev_status: null, last_action_at: iso } as O;
      return o;
    }) } : d);
    await fetch(`/api/b/${slug}/orders/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    load();
  }
  async function newOrder() {
    if (busy) return; setBusy(true);
    try {
      const r = await fetch(`/api/b/${slug}/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (r.ok) { const o: O = await r.json(); setShown({ o, qr: await QRCode.toDataURL(`${location.origin}/o/${o.token}`, { margin: 1, width: 640 }) }); setTab("active"); load(); }
    } finally { setBusy(false); }
  }

  const all = data?.orders;
  const match = useCallback((o: O) => !q.trim() || String(o.receipt_number).includes(q.trim().replace(/^#/, "")), [q]);
  const lists = useMemo(() => {
    const a = (all ?? []).filter(match);
    return {
      prep: a.filter((o) => o.status === "preparing"), ready: a.filter((o) => o.status === "ready"),
      served: a.filter((o) => o.status === "delivered").sort((x, y) => y.receipt_number - x.receipt_number),
      cancelled: a.filter((o) => o.status === "cancelled").sort((x, y) => y.receipt_number - x.receipt_number),
      counts: { active: (all ?? []).filter((o) => o.status === "preparing" || o.status === "ready").length, served: (all ?? []).filter((o) => o.status === "delivered").length, cancelled: (all ?? []).filter((o) => o.status === "cancelled").length },
    };
  }, [all, match]);

  if (authed === null) return <main className="grid min-h-dvh place-items-center"><Cup className="size-20 pulse" /></main>;
  if (!authed) return <Login slug={slug} onDone={load} />;
  if (!data) return null;

  const tNow = now + offset;
  const tabs: [Tab, string, number][] = [["active", t.tabActive, lists.counts.active], ["served", t.tabServed, lists.counts.served], ["cancelled", t.tabCancelled, lists.counts.cancelled]];

  return (
    <main className="flex min-h-dvh flex-col gap-3 p-3 md:p-5">
      <div className="sadu-edge -mx-3 -mt-3 md:-mx-5 md:-mt-5" aria-hidden="true" />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Mark className="size-10" /><h1 className="font-display text-3xl font-bold">{t.brand}</h1></div>
        <div className="flex items-center gap-2">
          <LangToggle />
          <a className="px-3 py-3 font-bold underline" href={`/admin/stats/${slug}`}>{t.stats}</a>
          <button className="btn min-w-48" disabled={busy} onClick={newOrder}>{t.newOrder}</button>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" className="flex gap-1 rounded-full border-2 border-line bg-card p-1">
          {tabs.map(([k, l, n]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-11 rounded-full px-4 font-bold transition ${tab === k ? "bg-accent text-accent-fg" : ""}`}>{l} <span className="opacity-70">{n}</span></button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} inputMode="numeric" placeholder={t.search} aria-label={t.search} className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-line bg-card px-4 md:max-w-xs" />
      </div>

      {tab === "active" ? (
        <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-2">
          <Column title={t.colPrep} count={lists.prep.length} tone="prep" empty={q ? t.noMatch : t.empty} hint={!q && lists.counts.active === 0 ? t.emptyHint : undefined}>
            {lists.prep.map((o) => <Card key={o.id} o={o} tNow={tNow} warn={data.cafe.warn} onUndo={() => act(o.id, "undo")} onCancel={() => act(o.id, "cancel")} main={{ label: t.btnReady, cls: "btn-ok", run: () => act(o.id, "ready") }} />)}
          </Column>
          <Column title={t.colReady} count={lists.ready.length} tone="ready" empty={q ? t.noMatch : t.empty}>
            {lists.ready.map((o) => <Card key={o.id} o={o} tNow={tNow} warn={999} onUndo={() => act(o.id, "undo")} onRing={() => act(o.id, "ring")} main={{ label: t.btnDelivered, cls: "", run: () => act(o.id, "delivered") }} />)}
          </Column>
        </div>
      ) : (
        <Column title={tab === "served" ? t.tabServed : t.tabCancelled} count={(tab === "served" ? lists.served : lists.cancelled).length} tone="served" empty={q ? t.noMatch : t.empty}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(tab === "served" ? lists.served : lists.cancelled).map((o) => <Card key={o.id} o={o} tNow={tNow} warn={999} frozen onUndo={() => {}} main={{ label: t.reopen, cls: "btn-ghost", run: () => act(o.id, "reopen") }} />)}
          </div>
        </Column>
      )}

      {shown && (
        <div className="fixed inset-0 z-10 grid place-items-center bg-[#12112f]/80 p-4" role="dialog" aria-modal="true">
          <div className="pop w-full max-w-md rounded-[2rem] bg-white p-6 text-center text-black">
            <p className="font-display text-7xl font-bold tabular-nums" dir="ltr">#{shown.o.receipt_number}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shown.qr} alt={t.qrAlt(shown.o.receipt_number)} className="mx-auto my-3 w-full max-w-72" />
            <p className="mb-3 text-sm">{t.qrHint}</p>
            <button className="btn w-full" onClick={() => setShown(null)}>{t.done}</button>
          </div>
        </div>
      )}
    </main>
  );
}

function Column({ title, count, tone, empty, hint, children }: { title: string; count: number; tone: "prep" | "ready" | "served"; empty: string; hint?: string; children: React.ReactNode }) {
  const dot = tone === "ready" ? "bg-ok" : tone === "prep" ? "bg-warn" : "bg-muted";
  return (
    <section className="card p-3">
      <h2 className="font-display mb-3 flex items-center gap-2 text-xl font-bold"><span className={`size-3 rounded-full ${dot}`} aria-hidden="true" />{title}<span className="rounded-full bg-line px-2 text-sm tabular-nums">{count}</span></h2>
      {count === 0 ? <div className="py-8 text-center text-muted"><Cup className="mx-auto mb-2 size-14 opacity-50" /><p className="font-bold">{empty}</p>{hint && <p className="mt-1 text-sm">{hint}</p>}</div> : <div className="flex flex-col gap-3">{children}</div>}
    </section>
  );
}

function Card({ o, tNow, warn, main, onUndo, onCancel, onRing, frozen }: { o: O; tNow: number; warn: number; main: { label: string; cls: string; run: () => void }; onUndo: () => void; onCancel?: () => void; onRing?: () => void; frozen?: boolean }) {
  const { t } = useLang();
  const mins = waitMinutes(o.created_at, new Date(tNow), frozen ? (o.ready_at ?? o.last_action_at) : null);
  const late = !frozen && mins >= warn;
  const undo = !frozen && canUndo(o, new Date(tNow));
  const rang = Math.max(0, (o.rings ?? 0) - 1);
  const [sent, setSent] = useState(false);
  return (
    <div className={`card-in rounded-2xl bg-card p-3 ${late ? "glow border-2 border-warn" : "border border-line"} ${o.status === "ready" ? "bg-[color-mix(in_srgb,var(--ok)_14%,var(--card))]" : ""}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2"><span className="font-display text-5xl font-bold leading-none tabular-nums" dir="ltr">#{o.receipt_number}</span>{o.scanned_at && o.status !== "delivered" && o.status !== "cancelled" && <span role="img" aria-label={t.scannedAria} title={t.scannedAria} className="text-xl">📱</span>}</span>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${late ? "bg-warn text-white" : "bg-line"}`}>{late ? "⚠ " : ""}{t.min(mins)}</span>
      </div>
      {!frozen && warn < 900 && <div className="mb-3 h-2.5 overflow-hidden rounded-full bg-line" role="presentation"><div className="meter-fill" style={{ transform: `scaleX(${Math.min(1, mins / warn)})` }} /></div>}
      {o.customer_name && <p className="mb-2 text-muted">{o.customer_name}</p>}
      {rang > 0 && <p className="mb-2 text-sm font-bold text-warn">🔔 {t.rang(rang)}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={`btn flex-1 ${main.cls}`} onClick={main.run}>{main.label}</button>
        {onRing && <button className="btn btn-amber" onClick={() => { onRing(); setSent(true); setTimeout(() => setSent(false), 1500); }}>{sent ? "✓ " : ""}{t.ring}</button>}
        {undo && <button className="btn btn-ghost" onClick={onUndo}>{t.undo}</button>}
        {!undo && onCancel && <button className="btn btn-ghost" aria-label={t.cancelAria} onClick={() => confirm(t.cancelConfirm) && onCancel()}>✕</button>}
      </div>
    </div>
  );
}

function Login({ slug, onDone }: { slug: string; onDone: () => void }) {
  const { t } = useLang();
  const [pin, setPin] = useState(""); const [err, setErr] = useState(""); const [shake, setShake] = useState(0);
  async function submit(p: string) {
    const r = await fetch(`/api/b/${slug}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: p }) });
    if (r.ok) onDone(); else { setErr(r.status === 429 ? t.tooMany : r.status === 403 ? t.paused : r.status >= 500 ? t.serverError : t.badPin); setPin(""); setShake((n) => n + 1); }
  }
  function press(d: string) { if (pin.length >= 6) return; setPin(pin + d); setErr(""); }
  return (
    <main className="world relative grid min-h-dvh place-items-center p-6">
      <LangToggle className="absolute end-3 top-3" />
      <div className="w-full max-w-xs text-center">
        <div className="float"><Mark className="mx-auto size-20" /></div>
        <h1 className="font-display fade-up my-3 text-3xl font-bold">{t.pinTitle}</h1>
        <div key={shake} className={`mb-2 flex justify-center gap-3 ${shake ? "shake" : ""}`} dir="ltr" aria-live="polite">
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`size-5 rounded-full border-2 border-accent transition ${i < pin.length ? "pop bg-accent" : ""}`} />)}
        </div>
        <p className="mb-2 min-h-6 font-bold text-warn" role="alert">{err}</p>
        <div className="grid grid-cols-3 gap-3" dir="ltr">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((d) => d === "✓"
            ? <button key={d} className="btn text-2xl" disabled={pin.length < 4} aria-label={t.confirm} onClick={() => submit(pin)}>✓</button>
            : <button key={d} className="btn btn-ghost bg-card text-2xl" aria-label={d === "⌫" ? "⌫" : undefined} onClick={() => d === "⌫" ? setPin(pin.slice(0, -1)) : press(d)}>{d}</button>)}
        </div>
      </div>
    </main>
  );
}
