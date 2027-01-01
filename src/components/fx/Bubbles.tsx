"use client";

import { useEffect, useRef } from "react";

/** Slow rising bubbles drawn on a canvas, with a few drifting shafts of light. */
export default function Bubbles({ count = 34 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const n = w < 640 ? Math.round(count * 0.6) : count;
    const mk = (fresh: boolean) => ({
      x: Math.random() * w,
      y: fresh ? h + Math.random() * 80 : Math.random() * h,
      r: 1.5 + Math.random() ** 2 * 9,
      v: 14 + Math.random() * 34,
      ph: Math.random() * 6.28,
      sw: 6 + Math.random() * 16,
    });
    const bs = Array.from({ length: n }, () => mk(false));
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const b of bs) {
        b.y -= b.v * dt; b.ph += dt * 1.3;
        if (b.y < -20) Object.assign(b, mk(true));
        const x = b.x + Math.sin(b.ph) * b.sw;
        const fade = Math.min(1, Math.max(0, (b.y + 20) / (h * 0.35)));
        ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 6.283);
        ctx.strokeStyle = `rgba(190,255,230,${0.35 * fade})`; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = `rgba(140,255,210,${0.05 * fade})`; ctx.fill();
        ctx.beginPath(); ctx.arc(x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.6, b.r * 0.22), 0, 6.283);
        ctx.fillStyle = `rgba(255,255,255,${0.55 * fade})`; ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [count]);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="ae-ray left-[12%] w-24" style={{ animationDelay: "0s" }} />
      <div className="ae-ray left-[38%] w-40" style={{ animationDelay: "-3s" }} />
      <div className="ae-ray left-[66%] w-28" style={{ animationDelay: "-6s" }} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
