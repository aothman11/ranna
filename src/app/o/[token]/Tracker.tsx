"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Footer from "@/components/Footer";
import LangToggle from "@/components/LangToggle";
import { Bell, Cup, Mark } from "@/components/Art";
import BeanCatch from "@/components/BeanCatch";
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
  const [game, setGame] = useState(false);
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

  if (err) return <Shell><Mark className="size-16" /><h1 className="font-display fade-up mt-4 text-3xl font-bold">{t.notFound}</h1><p className="fade-up-2 mt-2 text-muted">{t.notFoundSub}</p></Shell>;
  if (!v) return <Shell><Cup className="pulse size-24" /><p className="mt-2 text-muted">{t.loading}</p></Shell>;
  if (v.status === "cancelled") return <Shell><h1 className="font-display fade-up text-3xl font-bold">{t.cancelled(v.receipt_number)}</h1></Shell>;

  if (v.status === "ready") return (
    <main role="alert" className="world-ready relative grid min-h-dvh place-items-center overflow-hidden p-6 text-center">
      <LangToggle className="absolute end-3 top-3 !text-white !border-white/50" />
      {flash > 0 && <div key={flash} className="flash pointer-events-none absolute inset-0 bg-white" />}
      <div className="relative">
        <div className="relative mx-auto grid size-40 place-items-center" aria-hidden="true">
          <span className="ripple absolute inset-0 rounded-full border-4 border-white/70" /><span className="ripple ripple-2 absolute inset-0 rounded-full border-4 border-white/70" /><span className="ripple ripple-3 absolute inset-0 rounded-full border-4 border-white/70" />
          <div key={`b${flash}`} className="pop relative grid size-28 place-items-center rounded-full bg-white/15 text-white"><Bell className="size-16" /></div>
        </div>
        <p className="font-display fade-up mt-8 text-5xl font-bold">{t.readyTitle}</p>
        <p className="fade-up-2 mt-2 text-xl">{t.readyCome}</p>
        <p className="font-display pop mt-6 text-[clamp(4.5rem,24vw,6rem)] font-bold leading-none tabular-nums" dir="ltr">#{v.receipt_number}</p>
        {v.rings > 1 && <p className="fade-up mt-4 rounded-full bg-black/25 px-4 py-2 font-bold">🔔 {t.ringAgain}</p>}
        {v.scanned_at && v.ready_at && <p className="fade-up-3 mt-4 text-lg">{t.waited(fmt(new Date(v.ready_at).getTime() - new Date(v.scanned_at).getTime()))}</p>}
      </div>
    </main>
  );

  if (v.status === "delivered") return <Shell><Cup className="pop size-28 text-[#f2a900]" /><h1 className="font-display fade-up mt-3 text-3xl font-bold">{t.deliveredTitle(v.receipt_number)}</h1><p className="fade-up-2 mt-2 text-muted">{t.enjoy}</p><div className="fade-up-3 mt-8 grid w-full max-w-sm gap-2" aria-hidden="true"><div className="loom loom-sm loom-red" /><div className="loom loom-sm loom-saffron still" /><div className="loom loom-sm loom-red" /></div>{v.cafe_slug && <a href={`/c/${v.cafe_slug}`} className="btn fade-up-3 mt-8 inline-grid place-items-center px-8">{t.trackAnother}</a>}</Shell>;

  if (!started) return (
    <Shell>
      <Mark className="float size-20" />
      <h1 className="font-display fade-up mt-5 text-4xl font-bold">{t.introTitle}</h1>
      <p className="fade-up-2 mt-2 max-w-xs text-muted">{t.introSub}</p>
      <div className="card fade-up-2 mt-6 px-10 py-4"><p className="text-sm text-muted">{t.yourOrder}</p><p className="font-display pop text-7xl font-bold leading-none tabular-nums" dir="ltr">#{v.receipt_number}</p></div>
      <button className="btn fade-up-3 mt-8 w-full max-w-sm" onClick={start}>{t.enable}</button>
      <p className="fade-up-3 mt-3 max-w-xs text-sm text-muted">{t.enableHint}</p>
    </Shell>
  );

  const elapsed = v.scanned_at ? now + offset - new Date(v.scanned_at).getTime() : 0;
  const bands = ["loom-red", "loom-saffron", "loom-todo"] as const;
  return (
    <Shell>
      <p className="text-sm text-muted">{t.yourOrder}</p>
      <p className="font-display pop text-[clamp(4.5rem,24vw,6rem)] font-bold leading-none tabular-nums" dir="ltr">#{v.receipt_number}</p>
      <ol aria-label={t.loomLabel} className="mt-8 grid w-full max-w-sm gap-3 text-start">
        {t.steps.map((l, i) => {
          const state = i === 0 ? "done" : i === 1 ? "active" : "todo";
          return (
            <li key={i} className="band" aria-current={state === "active" ? "step" : undefined}>
              <span className={`flex items-center gap-2 text-sm ${state === "todo" ? "text-muted" : "font-bold"}`}>
                <span aria-hidden="true" className="grid size-5 place-items-center rounded-full border-2 border-current text-xs">{state === "done" ? "✓" : state === "active" ? "●" : ""}</span>{l}
              </span>
              <div className={`loom cq ${bands[i]}`} aria-hidden="true">{state === "active" && <span className="shuttle" />}</div>
            </li>
          );
        })}
      </ol>
      {v.ahead === 0 && <p role="status" className="fade-up glow mt-8 rounded-2xl bg-accent px-5 py-3 text-xl font-bold text-accent-fg">{t.nextBanner}</p>}
      <p className={`${v.ahead === 0 ? "mt-4" : "mt-8"} text-xl font-bold`}>{v.ahead === 0 ? t.nextLine : t.ahead(v.ahead)}</p>
      <p className="font-display mt-3 text-3xl font-bold tabular-nums text-muted" dir="ltr" aria-label={t.waitLabel}>{fmt(elapsed)}</p>
      {!game && <button className="btn btn-ghost mt-6 px-6" onClick={() => setGame(true)}>🫘 {t.playBtn}</button>}
      {game && <BeanCatch onClose={() => setGame(false)} />}
      <p className="pulse mt-6 text-sm text-muted">{t.keepOpen}</p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="world relative flex min-h-dvh flex-col">
      <div className="sadu-edge" aria-hidden="true" />
      <LangToggle className="absolute end-3 top-6 z-10" />
      <div className="flex flex-1 flex-col items-center justify-center p-6 pt-14 text-center">{children}</div>
      <Footer />
      <div className="sadu-edge flip" aria-hidden="true" />
    </main>
  );
}
