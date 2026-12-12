"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Footer from "@/components/Footer";
import { useNow } from "@/lib/useNow";
import { shouldAlertNext } from "@/lib/status";

type V = { receipt_number: number; status: "preparing" | "ready" | "delivered" | "cancelled"; ahead: number; scanned_at: string | null; ready_at: string | null; now: string };
const POLL_MS = 3000;

function beep(ctx: AudioContext) {
  [0, 0.35, 0.7].forEach((t) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
    const s = ctx.currentTime + t;
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.6, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.25);
    o.start(s); o.stop(s + 0.3);
  });
}
function softBeep(ctx: AudioContext) {
  [660, 880].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    const s = ctx.currentTime + i * 0.2;
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.35, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.18);
    o.start(s); o.stop(s + 0.2);
  });
}
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

export default function Tracker({ token }: { token: string }) {
  const [v, setV] = useState<V | null>(null);
  const [err, setErr] = useState(false);
  const [started, setStarted] = useState(false);
  const [offset, setOffset] = useState(0);
  const ctx = useRef<AudioContext | null>(null);
  const wake = useRef<WakeLockSentinel | null>(null);
  const prev = useRef<string | null>(null);
  const prevAhead = useRef<number | null>(null);
  const now = useNow();

  const apply = useCallback((d: V) => {
    setOffset(new Date(d.now).getTime() - Date.now());
    if (d.status === "ready" && prev.current && prev.current !== "ready") {
      try { if (ctx.current) beep(ctx.current); } catch {}
      try { navigator.vibrate?.([300, 150, 300, 150, 300]); } catch {}
    }
    if (shouldAlertNext(prevAhead.current, d.ahead, d.status)) {
      try { if (ctx.current) softBeep(ctx.current); } catch {}
      try { navigator.vibrate?.([200, 100, 200]); } catch {}
    }
    prevAhead.current = d.ahead; prev.current = d.status; setV(d);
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
    const t = setInterval(poll, POLL_MS);
    const onVis = async () => { if (document.visibilityState === "visible") { poll(); try { wake.current = (await navigator.wakeLock?.request("screen")) ?? null; } catch {} } };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); wake.current?.release().catch(() => {}); };
  }, [started, poll]);

  async function start() {
    try { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; ctx.current = new C(); await ctx.current.resume(); } catch {}
    try { wake.current = (await navigator.wakeLock?.request("screen")) ?? null; } catch {}
    setStarted(true);
    try { const r = await fetch(`/api/o/${token}`, { method: "POST" }); if (r.ok) apply(await r.json()); } catch {}
  }

  if (err) return <Shell><h1 className="text-2xl font-bold">الطلب غير موجود أو انتهت صلاحيته</h1><p className="mt-2 text-muted">اطلب من الكاشير رمزًا جديدًا.</p></Shell>;
  if (!v) return <Shell><p className="pulse text-muted">جارٍ التحميل…</p></Shell>;
  if (v.status === "cancelled") return <Shell><h1 className="text-2xl font-bold">تم إلغاء الطلب #{v.receipt_number}</h1></Shell>;

  if (v.status === "ready") return (
    <main role="alert" className="grid min-h-dvh place-items-center bg-green-700 p-6 text-center text-white">
      <div>
        <p className="text-8xl font-extrabold">✓</p>
        <p className="mt-4 text-3xl font-extrabold">طلبك جاهز</p>
        <p className="mt-2 text-xl">تفضّل إلى الكاشير</p>
        <p className="mt-6 text-6xl font-extrabold" dir="ltr">#{v.receipt_number}</p>
        {v.scanned_at && v.ready_at && <p className="mt-4 text-lg opacity-90">مدة الانتظار {fmt(new Date(v.ready_at).getTime() - new Date(v.scanned_at).getTime())}</p>}
      </div>
    </main>
  );

  if (v.status === "delivered") return <Shell><p className="text-6xl">☕</p><h1 className="mt-3 text-2xl font-bold">تم تسليم الطلب #{v.receipt_number}</h1><p className="mt-2 text-muted">بالعافية!</p></Shell>;

  if (!started) return (
    <Shell>
      <p className="text-muted">رقم طلبك</p>
      <p className="text-7xl font-extrabold" dir="ltr">#{v.receipt_number}</p>
      <button className="btn mt-8 w-full max-w-sm" onClick={start}>فعّل التنبيه وتتبّع طلبي</button>
      <p className="mt-3 text-sm text-muted">سيصدر هاتفك صوتًا عندما يجهز طلبك.</p>
    </Shell>
  );

  const elapsed = v.scanned_at ? now + offset - new Date(v.scanned_at).getTime() : 0;
  return (
    <Shell>
      <p className="text-muted">رقم طلبك</p>
      <p className="text-7xl font-extrabold" dir="ltr">#{v.receipt_number}</p>
      <ol className="mt-8 flex w-full max-w-sm justify-between text-center">
        {[["استلام الطلب", true], ["قيد التحضير", true], ["جاهز", false]].map(([l, on], i) => (
          <li key={i} className={`flex-1 ${on ? "font-bold" : "text-muted"}`}><span className={`mx-auto mb-1 grid size-9 place-items-center rounded-full border-2 ${on ? "border-accent bg-accent text-accent-fg" : "border-line"}`}>{on ? "✓" : i + 1}</span>{l as string}</li>
        ))}
      </ol>
      {v.ahead === 0 && <p role="status" className="mt-8 rounded-2xl bg-accent px-5 py-3 text-xl font-extrabold text-accent-fg">أنت التالي! ابقَ قريبًا</p>}
      <p className={`${v.ahead === 0 ? "mt-4" : "mt-8"} text-xl`}>{v.ahead === 0 ? "طلبك التالي في التحضير" : `قبلك ${v.ahead} ${v.ahead === 1 ? "طلب" : v.ahead === 2 ? "طلبان" : "طلبات"}`}</p>
      <p className="mt-4 text-4xl font-bold tabular-nums" dir="ltr" aria-label="مدة الانتظار">{fmt(elapsed)}</p>
      <p className="pulse mt-6 text-sm text-muted">أبقِ هذه الصفحة مفتوحة</p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-dvh flex-col"><div className="flex flex-1 flex-col items-center justify-center p-6 text-center">{children}</div><Footer /></main>;
}
