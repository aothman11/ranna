"use client";
import { useCallback, useEffect, useState } from "react";
import LangToggle from "@/components/LangToggle";
import { Cup, Mark } from "@/components/Art";
import { useLang } from "@/components/LangProvider";
import { isNewPin, isSlug } from "@/lib/validate";

type C = { id: string; slug: string; name: string; pos_enabled: boolean; paused: boolean; warn: number; today: number; orders7: number; avgPrepMin: number | null; adoptionPct: number | null };
const post = (url: string, body?: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
const randPin = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");

export default function Owner() {
  const { t } = useLang();
  const [cafes, setCafes] = useState<C[] | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const load = useCallback(async () => {
    const r = await fetch("/api/owner/cafes", { cache: "no-store" });
    if (r.status === 401) { setAuthed(false); return; }
    if (r.ok) { setCafes((await r.json()).cafes); setAuthed(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (authed === null) return <main className="grid min-h-dvh place-items-center"><Cup className="size-20 pulse" /></main>;
  if (!authed) return <Login onDone={load} />;
  return (
    <main className="mx-auto max-w-4xl p-4 md:p-6"><div className="sadu-edge fixed inset-x-0 top-0 z-10" aria-hidden="true" />
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Mark className="size-10" /><h1 className="text-2xl font-bold">{t.brand} · {t.ownerTitle}</h1></div>
        <div className="flex items-center gap-2"><LangToggle /><button className="btn btn-ghost" onClick={async () => { await post("/api/owner/logout"); setAuthed(false); }}>{t.signOut}</button></div>
      </header>
      <section className="mb-4 grid grid-cols-3 gap-3" aria-label="summary">
        {[[t.summaryCafes, cafes?.length ?? 0], [t.summaryToday, cafes?.reduce((a, c) => a + c.today, 0) ?? 0], [t.summary7, cafes?.reduce((a, c) => a + c.orders7, 0) ?? 0]].map(([l, v]) => (
          <div key={l as string} className="card fade-up p-3 text-center"><p className="text-xs text-muted">{l}</p><p className="font-display text-4xl font-bold tabular-nums">{v}</p></div>
        ))}
      </section>
      <AddCafe onDone={load} />
      <h2 className="mb-3 mt-6 text-lg font-extrabold">{t.ownerCafes} <span className="rounded-full bg-line px-2 text-sm">{cafes?.length ?? 0}</span></h2>
      {cafes?.length === 0 && <p className="text-muted">{t.noCafes}</p>}
      <div className="grid gap-3 md:grid-cols-2">{cafes?.map((c) => <CafeCard key={c.id} c={c} onChange={load} />)}</div>
    </main>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const { t } = useLang();
  const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const r = await post("/api/owner/login", { password: pw });
    if (r.ok) onDone(); else setErr(r.status === 503 ? t.ownerOff : r.status === 429 ? t.tooMany : r.status >= 500 ? t.serverError : t.ownerBad);
  }
  return (
    <main className="relative grid min-h-dvh place-items-center p-6"><LangToggle className="absolute end-3 top-3" />
      <form onSubmit={go} className="w-full max-w-xs text-center">
        <div className="float"><Mark className="mx-auto size-20" /></div>
        <h1 className="font-display my-3 text-3xl font-bold">{t.ownerTitle}</h1>
        <input type="password" autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} aria-label={t.ownerPassword} placeholder={t.ownerPassword} className="w-full rounded-2xl border-2 border-line bg-card p-4 text-center" dir="ltr" />
        <p role="alert" className="my-2 min-h-6 font-bold text-warn">{err}</p>
        <button className="btn w-full" disabled={!pw}>{t.login}</button>
      </form>
    </main>
  );
}

function AddCafe({ onDone }: { onDone: () => void }) {
  const { t } = useLang();
  const [name, setName] = useState(""); const [slug, setSlug] = useState(""); const [pin, setPin] = useState(""); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const valid = name.trim().length > 0 && isSlug(slug) && isNewPin(pin);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setMsg("");
    const r = await post("/api/owner/cafes", { name, slug, pin });
    if (r.status === 201) { setMsg(`${t.cafeCreated} ${pin}  ·  /b/${slug}`); setName(""); setSlug(""); setPin(""); onDone(); }
    else setErr(r.status === 409 ? t.slugTaken : t.invalidFields);
  }
  const f = "min-h-12 w-full rounded-xl border-2 border-line bg-card px-3";
  return (
    <form onSubmit={go} className="card grid gap-3 p-4 md:grid-cols-2">
      <h2 className="text-lg font-extrabold md:col-span-2">{t.addCafe}</h2>
      <label className="text-sm">{t.cafeName}<input className={f} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label>
      <label className="text-sm">{t.cafeSlug}<input className={f} dir="ltr" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} maxLength={30} /></label>
      <label className="text-sm">{t.pin4}
        <span className="flex gap-2"><input className={f} dir="ltr" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} />
        <button type="button" className="btn btn-ghost" onClick={() => setPin(randPin())}>{t.generate}</button></span></label>
      <div className="flex items-end"><button className="btn w-full" disabled={!valid}>{t.create}</button></div>
      <p role="alert" className="min-h-6 font-bold text-warn md:col-span-2">{err}</p>
      {msg && <p role="status" className="rounded-xl bg-line p-3 font-bold md:col-span-2" dir="auto">{msg}</p>}
    </form>
  );
}

function CafeCard({ c, onChange }: { c: C; onChange: () => void }) {
  const { t } = useLang();
  const [posKey, setPosKey] = useState(""); const [keyCopied, setKeyCopied] = useState(false);
  async function pos(action: "generate" | "revoke") {
    if (action === "revoke" && !confirm(t.posRevokeConfirm)) return;
    const r = await post(`/api/owner/cafes/${c.id}`, { pos: action });
    if (r.ok) { setPosKey(action === "generate" ? (await r.json()).key : ""); setPosErr(""); onChange(); }
    else setPosErr((await r.json().catch(() => ({}))).error === "setup_needed" ? t.setupNeeded : t.serverError);
  }
  const [posErr, setPosErr] = useState(""); const [warn, setWarn] = useState(String(c.warn)); const [setMsg, setSetMsg] = useState("");
  async function saveSettings(body: { warn?: number; paused?: boolean }) {
    const r = await post(`/api/owner/cafes/${c.id}`, body);
    setSetMsg(r.ok ? t.saved : t.invalidFields); if (r.ok) onChange();
  }
  const [copied, setCopied] = useState(false); const [editing, setEditing] = useState(false); const [pin, setPin] = useState(""); const [note, setNote] = useState("");
  const link = typeof location !== "undefined" ? `${location.origin}/b/${c.slug}` : `/b/${c.slug}`;
  async function save() {
    const r = await post(`/api/owner/cafes/${c.id}`, { pin });
    setNote(r.ok ? t.pinSaved : t.invalidFields); if (r.ok) { setEditing(false); setPin(""); }
  }
  const kv: [string, string][] = [[t.today, String(c.today)], [t.orders7, String(c.orders7)], [t.kAvg, c.avgPrepMin === null ? "—" : t.min(c.avgPrepMin)], [t.kAdoption, c.adoptionPct === null ? "—" : `${c.adoptionPct}%`]];
  return (
    <section className="card card-in p-4">
      <div className="mb-3"><h3 className="flex items-center gap-2 text-xl font-extrabold" dir="auto">{c.name}{c.paused && <span className="rounded-full bg-warn px-2 text-sm text-white">⏸ {t.pausedBadge}</span>}</h3><p className="text-sm text-muted" dir="ltr">/b/{c.slug}</p></div>
      <dl className="mb-3 grid grid-cols-2 gap-2">{kv.map(([k, v]) => <div key={k} className="rounded-xl bg-line/50 p-2"><dt className="text-xs text-muted">{k}</dt><dd className="text-xl font-extrabold tabular-nums">{v}</dd></div>)}</dl>
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-ghost !min-h-11 grid place-items-center !text-base" href={`/b/${c.slug}`}>{t.openBoard}</a>
        <a className="btn btn-ghost !min-h-11 grid place-items-center !text-base" href={`/admin/stats/${c.slug}`}>{t.openStats}</a>
        <a className="btn btn-ghost !min-h-11 grid place-items-center !text-base" href={`/admin/qr/${c.slug}`}>{t.qrPage}</a>
        <button className="btn btn-ghost !min-h-11 !text-base" onClick={async () => { await navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? t.copied : t.copyLink}</button>
        <button className="btn btn-amber !min-h-11 !text-base" onClick={() => setEditing(!editing)}>{t.resetPin}</button>
      </div>
      {editing && (
        <div className="fade-up mt-3 flex gap-2">
          <input aria-label={t.newPin} placeholder={t.newPin} className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3" dir="ltr" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          <button className="btn !min-h-12" disabled={!isNewPin(pin)} onClick={save}>{t.save}</button>
        </div>
      )}
      {note && <p role="status" className="mt-2 text-sm font-bold">{note}</p>}
      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-3">
        <label className="text-sm">{t.warnLabel}
          <span className="flex gap-2"><input className="min-h-10 w-20 rounded-xl border-2 border-line bg-card px-2 text-center" dir="ltr" inputMode="numeric" value={warn} onChange={(e) => setWarn(e.target.value.replace(/\D/g, "").slice(0, 3))} />
          <button className="btn btn-ghost !min-h-10 !text-sm" disabled={!(Number(warn) >= 1 && Number(warn) <= 120)} onClick={() => saveSettings({ warn: Number(warn) })}>{t.save}</button></span></label>
        <button className={`btn !min-h-10 !text-sm ${c.paused ? "" : "btn-amber"}`} onClick={() => saveSettings({ paused: !c.paused })}>{c.paused ? t.resumeCafe : t.pauseCafe}</button>
        {setMsg && <span role="status" className="text-sm font-bold">{setMsg}</span>}
      </div>
      <div className="mt-4 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{t.posTitle}</span>
          <span className={`rounded-full px-2 text-sm font-bold ${c.pos_enabled ? "bg-ok text-white" : "bg-line"}`}>{c.pos_enabled ? `✓ ${t.posOn}` : t.posOff}</span>
          <button className="btn btn-ghost !min-h-10 !text-sm" onClick={() => pos("generate")}>{c.pos_enabled ? t.posRotate : t.posGenerate}</button>
          {c.pos_enabled && <button className="btn btn-amber !min-h-10 !text-sm" onClick={() => pos("revoke")}>{t.posRevoke}</button>}
        </div>
        {posErr && <p role="alert" className="mt-2 text-sm font-bold text-warn">{posErr}</p>}
        {posKey && (
          <div className="fade-up mt-2 rounded-xl bg-line p-3 text-sm" dir="ltr">
            <p className="font-bold" dir="auto">{t.posShownOnce}</p>
            <code className="my-1 block break-all select-all">{posKey}</code>
            <button className="btn btn-ghost !min-h-9 !text-sm" onClick={async () => { await navigator.clipboard?.writeText(posKey); setKeyCopied(true); setTimeout(() => setKeyCopied(false), 1500); }}>{keyCopied ? t.copied : t.copyKey}</button>
            <p className="mt-2 font-bold" dir="auto">{t.posEndpoint}</p>
            <code className="block break-all select-all">{typeof location !== "undefined" ? location.origin : ""}/api/pos/{c.slug}/orders</code>
          </div>
        )}
      </div>
    </section>
  );
}
