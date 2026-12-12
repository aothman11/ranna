"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";

const ROUND_S = 30;
const H = 320;
const KEY = "ranna_bean_best";
const STITCH = ["#c8372d", "#f2a900", "#f6f1e7", "#22b3a6"];
type Kind = "bean" | "gold" | "burnt";
type Bean = { x: number; y: number; kind: Kind; r: number; rot: number; vy: number };
const POINTS: Record<Kind, number> = { bean: 1, gold: 5, burnt: -3 };

/** Optional waiting game. Pure client; best score stays in this phone's localStorage. */
export default function BeanCatch({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const cv = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"idle" | "play" | "over">("idle");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(ROUND_S);
  const [best, setBest] = useState(0);
  const [isNew, setIsNew] = useState(false);
  const cup = useRef(0.5);
  const final = useRef(0);

  useEffect(() => { try { setBest(Number(localStorage.getItem(KEY)) || 0); } catch {} }, []);

  const finish = useCallback(() => {
    const s = final.current;
    setScore(s); setPhase("over");
    setBest((b) => {
      if (s > b) { setIsNew(true); try { localStorage.setItem(KEY, String(s)); } catch {} return s; }
      setIsNew(false); return b;
    });
  }, []);

  useEffect(() => {
    if (phase !== "play") return;
    const canvas = cv.current; if (!canvas) return;
    const c = canvas.getContext("2d"); if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    canvas.width = w * dpr; canvas.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const beans: Bean[] = []; const stitches: string[] = [];
    let elapsed = 0, spawn = 0, last = performance.now(), pts = 0, shownLeft = ROUND_S, raf = 0;
    final.current = 0; setScore(0); setLeft(ROUND_S);
    const cupY = H - 58, cupW = 72;

    function drawBean(b: Bean) {
      c!.save(); c!.translate(b.x, b.y); c!.rotate(b.rot);
      c!.fillStyle = b.kind === "gold" ? "#f2a900" : b.kind === "burnt" ? "#0b0a1f" : "#8a5a3c";
      if (b.kind === "gold") { c!.shadowColor = "#f2a900"; c!.shadowBlur = 14; }
      c!.beginPath(); c!.ellipse(0, 0, b.r * 0.75, b.r, 0, 0, Math.PI * 2); c!.fill(); c!.shadowBlur = 0;
      c!.strokeStyle = b.kind === "burnt" ? "#c8372d" : "rgba(18,17,47,.55)"; c!.lineWidth = 2.5; c!.lineCap = "round";
      c!.beginPath();
      if (b.kind === "burnt") { c!.moveTo(-6, -6); c!.lineTo(6, 6); c!.moveTo(6, -6); c!.lineTo(-6, 6); }
      else { c!.moveTo(0, -b.r * 0.8); c!.quadraticCurveTo(b.r * 0.4, 0, 0, b.r * 0.8); }
      c!.stroke(); c!.restore();
    }
    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05); last = now; elapsed += dt;
      const rem = Math.max(0, Math.ceil(ROUND_S - elapsed));
      if (rem !== shownLeft) { shownLeft = rem; setLeft(rem); }
      if (elapsed >= ROUND_S) { final.current = Math.max(0, pts); finish(); return; }
      spawn -= dt;
      if (spawn <= 0) {
        spawn = Math.max(0.32, 0.7 - elapsed * 0.012);
        const roll = Math.random();
        const kind: Kind = roll < 0.12 ? "gold" : roll < 0.3 ? "burnt" : "bean";
        beans.push({ x: 20 + Math.random() * (w - 40), y: -20, kind, r: 13, rot: Math.random() * 6, vy: 150 + Math.random() * 70 + elapsed * 3 });
      }
      c!.clearRect(0, 0, w, H);
      const cx = cup.current * w;
      for (let i = beans.length - 1; i >= 0; i--) {
        const b = beans[i]; b.y += b.vy * dt; b.rot += dt * 2;
        if (b.y + b.r >= cupY && b.y - b.r <= cupY + 24 && Math.abs(b.x - cx) < cupW / 2 + 4) {
          pts += POINTS[b.kind]; final.current = Math.max(0, pts); setScore(Math.max(0, pts));
          if (b.kind !== "burnt") { stitches.push(STITCH[stitches.length % STITCH.length]); try { if (b.kind === "gold") navigator.vibrate?.(20); } catch {} }
          beans.splice(i, 1); continue;
        }
        if (b.y - b.r > H) { beans.splice(i, 1); continue; }
        drawBean(b);
      }
      // cup
      c!.fillStyle = "#f6f1e7"; c!.beginPath(); c!.moveTo(cx - cupW / 2, cupY); c!.lineTo(cx + cupW / 2, cupY); c!.lineTo(cx + cupW / 2 - 9, cupY + 40); c!.quadraticCurveTo(cx, cupY + 48, cx - cupW / 2 + 9, cupY + 40); c!.closePath(); c!.fill();
      c!.fillStyle = "#c8372d"; c!.fillRect(cx - cupW / 2 + 6, cupY + 14, cupW - 12, 5);
      // woven row: one stitch per catch, wraps when the row is full
      const cell = 12, per = Math.floor(w / cell), n = stitches.length;
      for (let i = 0; i < Math.min(n, per); i++) {
        const idx = n > per ? n - per + i : i;
        c!.fillStyle = stitches[idx]; c!.fillRect(i * cell + 1, H - 14, cell - 2, 10);
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, finish]);

  function moveTo(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    cup.current = Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width));
  }
  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft") { cup.current = Math.max(0.05, cup.current - 0.07); e.preventDefault(); }
    if (e.key === "ArrowRight") { cup.current = Math.min(0.95, cup.current + 0.07); e.preventDefault(); }
  }

  return (
    <section className="card fade-up mx-auto mt-6 w-full max-w-sm overflow-hidden text-start" aria-label={t.gameTitle}>
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <h2 className="font-display text-xl font-bold">{t.gameTitle}</h2>
        <button className="lang-toggle" onClick={onClose} aria-label={t.gameClose}>✕</button>
      </div>
      <div className="mt-1 flex justify-between px-4 text-sm tabular-nums text-muted" dir="ltr">
        <span>{t.gameScore}: <b className="text-fg">{score}</b></span>
        <span>{t.gameBest}: <b className="text-fg">{best}</b></span>
        <span>{t.gameTime}: <b className="text-fg">{left}</b></span>
      </div>
      <div className="relative mt-2" style={{ height: H }}>
        <canvas ref={cv} tabIndex={0} role="application" aria-label={t.gameCanvas} onPointerDown={moveTo} onPointerMove={moveTo} onKeyDown={onKey}
          className="block w-full touch-none" style={{ height: H }} />
        {phase !== "play" && (
          <div className="absolute inset-0 grid place-items-center bg-[#12112f]/85 p-5 text-center">
            <div>
              {phase === "over" && <p className="pop font-display text-2xl font-bold">{t.gameOver(score)}</p>}
              {phase === "over" && isNew && score > 0 && <p className="pop mt-1 font-bold text-[#f2a900]">{t.gameNewBest}</p>}
              {phase === "idle" && <p className="mx-auto max-w-[16rem] text-sm text-muted">{t.gameHelp}</p>}
              <button className="btn mt-4 px-8" onClick={() => { setIsNew(false); setPhase("play"); }}>{phase === "over" ? t.gameAgain : t.gameStart}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
