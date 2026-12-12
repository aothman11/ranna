"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Footer from "@/components/Footer";
import LangToggle from "@/components/LangToggle";
import { Bell, Cup } from "@/components/Art";
import { useLang } from "@/components/LangProvider";
import { useNow } from "@/lib/useNow";
import { shouldAlertNext } from "@/lib/status";

type V = { cafe_slug: string | null; receipt_number: number; status: "preparing" | "ready" | "delivered" | "cancelled"; ahead: number; scanned_at: string | null; ready_at: string | null; rings: number; now: string };
const POLL_MS = 3000;

function tones(ctx: AudioContext, freqs: number[], gap: number, peak: number, len: number) {
  freqs.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    const s = ctx.currentTime + i * gap;
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(peak, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + len);
    o.start(s); o.stop(s + len + 0.05);
  });
}
const readyBeep = (c: AudioContext) => tones(c, [880, 880, 880], 0.35, 0.6, 0.25);
const nextBeep = (c: AudioContext) => tones(c, [660, 880], 0.2, 0.35, 0.18);
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

export default function Tracker({ token }: { token: string }) {
  const { t } = useLang();
  const [v, setV] = useState<V | null>(null);
  const [err, setErr] = useState(false);
  const [started, setStarted] = useState(false);
  const [offset, setOffset] = useState(0);
  const [flash, setFlash] = useState(0);
  const ctx = useRef<AudioContext | null>(null);
  const wake = useRef<WakeLockSentinel | null>(null);
  const prevRings = useRef<number | null>(null);
  const prevAhead = useRef<number | null>(null);
  const now = useNow();

  const apply = useCallback((d: V) => {
    setOffset(new Date(d.now).getTime() - Date.now());
    // Ready (rings 0 -> 1) and every "ring again" (rings +1) alert the customer.
    if (d.status === "ready" && prevRings.current !== null && d.rings > prevRings.current) {
      try { if (ctx.current) readyBeep(ctx.current); } catch {}
      try { navigator.vibrate?.([300, 150, 300, 150, 300]); } catch {}
      setFlash((n) => n + 1);
    }
    if (shouldAlertNext(prevAhead.current, d.ahead, d.status)) {
      try { if (ctx.current) nextBeep(ctx.current); } catch {}
      try { navigator.vibrate?.([200, 100, 200]); } catch {}
    }
    prevRings.current = d.rings; prevAhead.current = d.ahead; setV(d);
  }, []);

  const poll = useCallback(async () => {
    try {
      const r = await fetch(`/api/o/${token}`, { cache: "no-store" });
      if (r.status === 404) { setErr(true); return; }
      if (r.ok) apply(await r.json());
    } catch { /* offline: keep last state, retry on next tick */ }
  }, [token, apply]);

  useEffect(() => { poll(); }, [poll]);
  useEffect(() => {
    if (!started) return;
    const timer = setInterval(poll, POLL_MS);
    const onVis = async () => { if (document.visibilityState === "visible") { poll(); try { wake.current = (await navigator.wakeLock?.request("screen")) ?? null; } catch {} } };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVis); wake.current?.release().catch(() => {}); };
  }, [started, poll]);

  async function start() {
    try { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; ctx.current = new C(); await ctx.current.resume(); } catch {}
    try { wake.current = (await navigator.wakeLock?.request("screen")) ?? null; } catch {}
    setStarted(true);
    try { const r = await fetch(`/api/o/${token}`, { method: "POST" }); if (r.ok) apply(await r.json()); } catch {}
  }

  if (err) return <Shell><h1 className="fade-up text-2xl font-extrabold">{t.notFound}</h1><p className="fade-up-2 mt-2 text-muted">{t.notFoundSub}</p></Shell>;
  if (!v) return <Shell><Cup className="size-24 pulse" /><p className="mt-2 text-muted">{t.loading}</p></Shell>;
  if (v.status === "cancelled") return <Shell><h1 className="fade-up text-2xl font-extrabold">{t.cancelled(v.receipt_number)}</h1></Shell>;

  if (v.status === "ready") return (
    <main role="alert" className="relative grid min-h-dvh place-items-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_30%,#22a35a,#14672f)] p-6 text-center text-white">
      <LangToggle className="absolute end-3 top-3 !text-white !border-white/40" />
      {flash > 0 && <div key={flash} className="flash pointer-events-none absolute inset-0 bg-white" />}
      <div className="relative">
        <div className="relative mx-auto grid size-40 place-items-center" aria-hidden="true">
          <span className="ripple absolute inset-0 rounded-full border-4 border-white/70" /><span className="ripple ripple-2 absolute inset-0 rounded-full border-4 border-white/70" /><span className="ripple ripple-3 absolute inset-0 rounded-full border-4 border-white/70" />
          <div key={`b${flash}`} className="pop relative grid size-28 place-items-center rounded-full bg-white/15 text-white backdrop-blur"><Bell className="size-16" /></div>
        </div>
        <p className="fade-up mt-8 text-4xl font-extrabold">{t.readyTitle}</p>
        <p className="fade-up-2 mt-2 text-xl opacity-95">{t.readyCome}</p>
        <p className="pop mt-6 text-7xl font-extrabold tabular-nums" dir="ltr">#{v.receipt_number}</p>
        {v.rings > 1 && <p className="fade-up mt-4 rounded-full bg-white/20 px-4 py-2 font-bold">🔔 {t.ringAgain}</p>}
        {v.scanned_at && v.ready_at && <p className="fade-up-3 mt-4 text-lg opacity-90">{t.waited(fmt(new Date(v.ready_at).getTime() - new Date(v.scanned_at).getTime()))}</p>}
      </div>
    </main>
  );

  if (v.status === "delivered") return <Shell><p className="pop text-7xl">☕</p><h1 className="fade-up mt-3 text-2xl font-extrabold">{t.deliveredTitle(v.receipt_number)}</h1><p className="fade-up-2 mt-2 text-muted">{t.enjoy}</p>{v.cafe_slug && <a href={`/c/${v.cafe_slug}`} className="btn fade-up-3 mt-8 inline-grid place-items-center px-8">{t.trackAnother}</a>}</Shell>;

  if (!started) return (
    <Shell>
      <div className="float"><Cup className="size-36" /></div>
      <h1 className="fade-up mt-4 text-3xl font-extrabold">{t.introTitle}</h1>
      <p className="fade-up-2 mt-2 max-w-xs text-muted">{t.introSub}</p>
      <div className="card fade-up-2 mt-6 px-8 py-4"><p className="text-sm text-muted">{t.yourOrder}</p><p className="pop text-6xl font-extrabold tabular-nums" dir="ltr">#{v.receipt_number}</p></div>
      <button className="btn fade-up-3 mt-8 w-full max-w-sm" onClick={start}>{t.enable}</button>
      <p className="fade-up-3 mt-3 text-sm text-muted">{t.enableHint}</p>
    </Shell>
  );

  const elapsed = v.scanned_at ? now + offset - new Date(v.scanned_at).getTime() : 0;
  return (
    <Shell>
      <Cup className="size-20" />
      <div className="relative mt-2 grid size-56 place-items-center">
        <svg className="spin-slow absolute inset-0" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="var(--line)" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="var(--accent2)" strokeWidth="3" strokeLinecap="round" strokeDasharray="70 220" />
        </svg>
        <div><p className="text-sm text-muted">{t.yourOrder}</p><p className="pop text-7xl font-extrabold tabular-nums" dir="ltr">#{v.receipt_number}</p></div>
      </div>
      <ol className="mt-6 flex w-full max-w-sm items-start">
        {t.steps.map((l, i) => {
          const state = i === 0 ? "done" : i === 1 ? "active" : "todo";
          return (
            <li key={i} className="relative flex-1 text-center">
              {i > 0 && <span className={`absolute top-[18px] h-1 rounded ${state === "todo" ? "bg-line" : "bg-accent"}`} style={{ insetInlineEnd: "50%", width: "100%" }} aria-hidden="true" />}
              <span className={`relative z-[1] mx-auto mb-1 grid size-9 place-items-center rounded-full border-2 font-bold ${state === "done" ? "border-accent bg-accent text-accent-fg" : state === "active" ? "node-pulse border-accent bg-card" : "border-line bg-card text-muted"}`}>{state === "done" ? "✓" : i + 1}</span>
              <span className={`text-sm ${state === "todo" ? "text-muted" : "font-bold"}`}>{l}</span>
            </li>
          );
        })}
      </ol>
      {v.ahead === 0 && <p role="status" className="fade-up glow mt-8 rounded-2xl bg-accent px-5 py-3 text-xl font-extrabold text-accent-fg">{t.nextBanner}</p>}
      <p className={`${v.ahead === 0 ? "mt-4" : "mt-8"} text-xl font-bold`}>{v.ahead === 0 ? t.nextLine : t.ahead(v.ahead)}</p>
      <p className="card mt-4 px-6 py-2 text-3xl font-extrabold tabular-nums" dir="ltr" aria-label={t.waitLabel}>⏱ {fmt(elapsed)}</p>
      <p className="pulse mt-5 text-sm text-muted">{t.keepOpen}</p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col">
      <LangToggle className="absolute end-3 top-3 z-10" />
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">{children}</div>
      <Footer />
    </main>
  );
}
