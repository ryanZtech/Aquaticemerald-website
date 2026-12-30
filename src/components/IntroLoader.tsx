"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

/**
 * Intro on every visit. A small tank sits in the middle of a black screen.
 * White lines squiggle around, settle onto the outline of the tank, then the
 * wood and plants are drawn in. Colour fills in between the lines and the
 * real photo fades in, as a transparent cut-out lying straight on the black.
 *
 * All the line work is drawn in code (no image tracing), so it can be tuned
 * here. SPEED makes the whole thing faster (1 = about 5.3 seconds).
 */

import { LOGO_POLYS } from "./logoLines";

const PHOTO = "/tank-cutout.webp"; // transparent cut-out, lies straight on the black
const LOGO = "/logo.png";
const LOGO_PX = 76; // about 2 cm on screen
const SPEED = 1.15;
// Path data below was traced in a 900 x 763 box; the cut-out starts 31px in from the left.
const OFF_X = 31;
const SRC_W = 822;
const SRC_H = 758;
type Pt = [number, number];
interface Strand {
  pts: Pt[];
  start: number;
  dur: number;
  width: number;
  alpha: number;
  phase: number;
  col: [number, number, number];
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evenly spaced points along a straight-segment polyline. */
function lin(points: Pt[], step = 5): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < n; k++) {
      out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Smooth curve through points (Catmull-Rom). */
function spline(points: Pt[], seg = 10): Pt[] {
  if (points.length < 3) return lin(points);
  const out: Pt[] = [];
  const p = [points[0], ...points, points[points.length - 1]];
  for (let i = 1; i < p.length - 2; i++) {
    for (let k = 0; k < seg; k++) {
      const t = k / seg;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([
        f(p[i - 1][0], p[i][0], p[i + 1][0], p[i + 2][0]),
        f(p[i - 1][1], p[i][1], p[i + 1][1], p[i + 2][1]),
      ]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function buildStrands(): Strand[] {
  const r = rng(7);
  const strands: Strand[] = [];
  // Lines start white and turn these colours (a few shades lighter than the tank).
  let col: [number, number, number] = [205, 232, 222];
  const add = (
    pts: Pt[],
    start: number,
    dur: number,
    width = 1.4,
    alpha = 0.9,
  ) => strands.push({ pts, start, dur, width, alpha, phase: r() * 6.28, col });

  // Glass: four sides that squiggle in and meet at the corners
  add(lin([[75, 195], [830, 195]]), 0.0, 1.0, 1.6);
  add(lin([[830, 195], [830, 710]]), 0.1, 1.0, 1.6);
  add(lin([[830, 710], [75, 710]]), 0.2, 1.0, 1.6);
  add(lin([[75, 710], [75, 195]]), 0.3, 1.0, 1.6);
  // Water line and substrate
  col = [150, 225, 205];
  add(lin([[85, 277], [815, 275]]), 0.7, 0.9, 1.1, 0.7);
  add(spline([[88, 640], [250, 628], [450, 644], [650, 630], [815, 640]]), 0.8, 1.0, 1.2, 0.8);
  add(lin([[90, 695], [815, 695]]), 0.9, 0.8, 1.1, 0.7);
  // Light and stand
  col = [200, 214, 210];
  add(lin([[150, 5], [770, 5], [765, 95], [155, 100], [150, 5]]), 0.4, 1.2, 1.5);
  add(lin([[100, 20], [100, 230]]), 0.6, 0.8, 1.3);
  add(lin([[775, 20], [775, 200]]), 0.6, 0.8, 1.3);
  // Cabinet base
  col = [185, 195, 192];
  add(lin([[65, 710], [840, 712], [840, 755], [65, 755], [65, 710]]), 0.5, 1.2, 1.5);
  // Pipes
  col = [170, 235, 225];
  add(spline([[48, 160], [110, 150], [125, 200], [118, 330]]), 0.9, 0.9, 1.3, 0.8);
  add(spline([[40, 170], [36, 330], [38, 500]]), 1.0, 0.9, 1.3, 0.8);
  add(spline([[780, 172], [822, 168], [826, 330]]), 1.0, 0.9, 1.3, 0.8);

  // Driftwood (each branch drawn as two edges)
  col = [226, 160, 124];
  const wood: Pt[][] = [
    [[160, 405], [210, 450], [270, 520], [305, 590]],
    [[155, 420], [205, 490], [250, 570], [300, 600]],
    [[280, 495], [380, 470], [500, 440], [580, 415]],
    [[275, 518], [380, 502], [520, 472], [585, 442]],
    [[400, 560], [480, 548], [560, 520], [585, 525]],
    [[405, 582], [490, 577], [570, 547]],
    [[360, 420], [400, 370], [430, 325]],
    [[376, 426], [416, 382], [442, 336]],
    [[620, 560], [690, 570], [780, 585]],
  ];
  wood.forEach((w, i) => add(spline(w), 1.1 + i * 0.07, 1.0, 1.3, 0.8));

  // Red stem plants on the left
  col = [255, 125, 125];
  for (let i = 0; i < 11; i++) {
    const bx = 150 + i * 17;
    const by = 515 - r() * 40;
    const tx = bx + (r() - 0.3) * 100;
    const ty = 285 + r() * 120;
    const mid: Pt = [bx + (tx - bx) * 0.35 + (r() - 0.5) * 30, by - (by - ty) * 0.5];
    const stem: Pt[] = [[bx, by], mid, [tx, ty]];
    const leaf: Pt[] = [];
    for (let k = 0; k < 6; k++) leaf.push([tx + (k % 2 ? 12 : -12) * r(), ty + k * 9]);
    add(spline([...stem, ...leaf.slice(0, 3)]), 1.5 + i * 0.05, 0.9, 1.1, 0.75);
  }
  // Green plants in the middle
  col = [150, 232, 130];
  for (let i = 0; i < 8; i++) {
    const bx = 290 + i * 20;
    const tx = bx + (r() - 0.4) * 60;
    const ty = 395 + r() * 60;
    add(spline([[bx, 505], [bx + (tx - bx) * 0.4, (505 + ty) / 2], [tx, ty]]), 1.8 + i * 0.05, 0.8, 1.1, 0.75);
  }
  // Carpet: lots of small curls along the bottom
  col = [185, 242, 120];
  for (let i = 0; i < 34; i++) {
    const cx = 95 + (i / 33) * 715 + (r() - 0.5) * 14;
    const cy = 622 - r() * 22;
    const rad = 6 + r() * 7;
    const pts: Pt[] = [];
    const a0 = r() * 6.28;
    for (let k = 0; k < 7; k++) {
      const a = a0 + (k / 6) * 5.2;
      pts.push([cx + Math.cos(a) * rad * (1 - k * 0.05), cy + Math.sin(a) * rad * 0.7]);
    }
    add(spline(pts, 5), 2.0 + (i / 33) * 0.6, 0.6, 1.0, 0.7);
  }
  // The four glass sides are drawn slowly first (the outline of the tank),
  // then everything else curls in quickly.
  strands.forEach((st, i) => {
    if (i < 4) {
      st.start = i * 0.36;
      st.dur = 1.0;
    } else {
      st.start = 1.65 + (st.start - 0.4) * 0.72;
      st.dur *= 0.78;
    }
  });
  return strands;
}

function buildLogoStrands(): Strand[] {
  const r = rng(11);
  return LOGO_POLYS.map((poly) => {
    const closed: Pt[] = [...poly, poly[0]];
    return {
      pts: lin(closed, 1.2),
      start: r() * 1.5,
      dur: 1.3,
      width: 1,
      alpha: 0.9,
      phase: r() * 6.28,
      col: [127, 227, 184] as [number, number, number],
    };
  });
}

function drawStrands(
  ctx: CanvasRenderingContext2D,
  strands: Strand[],
  t: number,
  sx: number,
  sy: number,
  offX: number,
  amp: number,
  lineScale: number,
  fade: number,
  mix = 0,
) {
  for (const s of strands) {
    const p = clamp01((t - s.start) / s.dur);
    if (p <= 0) continue;
    const e = easeInOut(p);
    const n = Math.max(2, Math.floor(e * s.pts.length));
    const a = amp * Math.pow(1 - e, 1.5);
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const [px, py] = s.pts[k];
      const ox =
        (Math.sin(k * 0.23 + s.phase + t * 9) + 0.6 * Math.sin(k * 0.09 - s.phase * 1.3 + t * 6.3)) * a;
      const oy =
        (Math.cos(k * 0.19 + s.phase * 0.7 + t * 8.1) + 0.6 * Math.cos(k * 0.07 + s.phase - t * 5.2)) * a;
      if (k === 0) ctx.moveTo((px - offX) * sx + ox, py * sy + oy);
      else ctx.lineTo((px - offX) * sx + ox, py * sy + oy);
    }
    const c = s.col.map((v) => Math.round(255 + (v - 255) * mix));
    ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${s.alpha * fade})`;
    ctx.lineWidth = s.width * lineScale;
    ctx.stroke();
  }
}

const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// Colour grows outwards from these spots to fill in between the lines.
const SEEDS = [
  { x: 230, y: 420, R: 330, t0: 2.65, dur: 1.2 },
  { x: 150, y: 620, R: 280, t0: 2.85, dur: 1.1 },
  { x: 330, y: 620, R: 280, t0: 2.95, dur: 1.1 },
  { x: 510, y: 620, R: 280, t0: 3.05, dur: 1.1 },
  { x: 690, y: 620, R: 280, t0: 3.15, dur: 1.1 },
  { x: 420, y: 500, R: 300, t0: 2.75, dur: 1.2 },
  { x: 450, y: 450, R: 540, t0: 2.85, dur: 1.3 },
  { x: 460, y: 60, R: 420, t0: 3.15, dur: 1.0 },
  { x: 450, y: 380, R: 820, t0: 3.35, dur: 1.0 },
];

export default function IntroLoader() {
  // wait = black cover only (server-rendered, so there is no flash of the page), play = animation, done = gone.
  const [phase, setPhase] = useState<"wait" | "play" | "done">("wait");
  const [size, setSize] = useState({ w: 360, h: 332 });
  const [showPhoto, setShowPhoto] = useState(false);
  const [showText, setShowText] = useState(false);
  const [ending, setEnding] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const lineRef = useRef<HTMLCanvasElement>(null);
  const colourRef = useRef<HTMLCanvasElement>(null);
  const logoLineRef = useRef<HTMLCanvasElement>(null);

  // 1. Decide whether to play, and load the photo.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("done");
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      const w = Math.min(360, Math.round(window.innerWidth * 0.8));
      setSize({ w, h: Math.round((w * SRC_H) / SRC_W) });
      setPhase("play");
    };
    img.onerror = () => setPhase("done");
    img.src = PHOTO;
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Run the animation once the canvases exist.
  useEffect(() => {
    if (phase !== "play") return;
    const lineCanvas = lineRef.current;
    const colourCanvas = colourRef.current;
    const photo = imgRef.current;
    const logoCanvas = logoLineRef.current;
    if (!lineCanvas || !colourCanvas || !photo || !logoCanvas) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { w: W, h: H } = size;
    for (const c of [lineCanvas, colourCanvas]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    logoCanvas.width = Math.round(LOGO_PX * dpr);
    logoCanvas.height = Math.round(LOGO_PX * dpr);
    const lctx = lineCanvas.getContext("2d");
    const gctx = logoCanvas.getContext("2d");
    const cctx = colourCanvas.getContext("2d");
    const mask = document.createElement("canvas");
    mask.width = Math.round(W * dpr);
    mask.height = Math.round(H * dpr);
    const mctx = mask.getContext("2d");
    if (!lctx || !cctx || !mctx || !gctx) return;

    const sx = W / SRC_W;
    const sy = H / SRC_H;
    const strands = buildStrands();
    const logoStrands = buildLogoStrands();
    const amp = 24 * (W / 360);
    const timers: ReturnType<typeof setTimeout>[] = [];
    let raf = 0;
    let finished = false;
    const t0 = performance.now();

    // real-time moments (ms)
    timers.push(setTimeout(() => setShowText(true), 3000));
    timers.push(setTimeout(() => setShowPhoto(true), 3260));
    timers.push(setTimeout(() => setEnding(true), 4300)); // tank fades, logo + name meet in the middle
    timers.push(setTimeout(() => setFadeOut(true), 5150));
    timers.push(setTimeout(() => setPhase("done"), 5750));

    const frame = (now: number) => {
      if (finished) return;
      const t = ((now - t0) / 1000) * SPEED;

      // Colour filling in between the lines
      if (t > 2.6 && t < 4.5) {
        mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        mctx.clearRect(0, 0, W, H);
        for (const s of SEEDS) {
          const p = clamp01((t - s.t0) / s.dur);
          if (p <= 0) continue;
          const rad = Math.max(1, s.R * sx * easeInOut(p));
          const g = mctx.createRadialGradient((s.x - OFF_X) * sx, s.y * sy, 0, (s.x - OFF_X) * sx, s.y * sy, rad);
          g.addColorStop(0, "rgba(0,0,0,1)");
          g.addColorStop(0.6, "rgba(0,0,0,1)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          mctx.fillStyle = g;
          mctx.fillRect(0, 0, W, H);
        }
        cctx.setTransform(1, 0, 0, 1, 0, 0);
        cctx.globalCompositeOperation = "source-over";
        cctx.clearRect(0, 0, colourCanvas.width, colourCanvas.height);
        cctx.drawImage(photo, 0, 0, colourCanvas.width, colourCanvas.height);
        cctx.globalCompositeOperation = "destination-in";
        cctx.drawImage(mask, 0, 0);
        cctx.globalCompositeOperation = "source-over";
      }

      // White squiggling lines
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.clearRect(0, 0, W, H);
      lctx.lineCap = "round";
      lctx.lineJoin = "round";
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gctx.clearRect(0, 0, LOGO_PX, LOGO_PX);
      gctx.lineCap = "round";
      gctx.lineJoin = "round";
      const fade = 1 - clamp01((t - 3.9) / 0.6);
      const mix = clamp01((t - 1.75) / 0.9); // white -> colour after the slow outline
      if (fade > 0) {
        drawStrands(lctx, strands, t, sx, sy, OFF_X, amp, W / 360, fade, mix);
        // The logo draws itself at the same moment, small, above the tank.
        drawStrands(gctx, logoStrands, t, LOGO_PX / 100, LOGO_PX / 100, 0, 4, 1, fade, mix);
      }

      if (t < 4.7) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      finished = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [phase, size]);

  if (phase === "done") return null;

  // Everything is positioned from the centre of the screen so the logo and
  // name can slide in and meet there at the end.
  const tankCY = -24;
  const half = LOGO_PX / 2;
  const logoCY = tankCY - size.h / 2 - 38 - half;
  const TEXT_H = 68;
  const textCY = tankCY + size.h / 2 + 30 + TEXT_H / 2;
  const slide = { duration: 1.0, ease: [0.65, 0, 0.35, 1] as const };

  return (
    <motion.div
      aria-hidden="true"
      className="ae-intro fixed inset-0 z-[200] bg-[#0a0c0b] flex items-center justify-center"
      initial={{ opacity: 1 }}
      animate={{ opacity: fadeOut ? 0 : 1 }}
      transition={{ duration: 0.55, ease: "easeInOut" }}
      style={{ pointerEvents: fadeOut ? "none" : "auto" }}
    >
      {phase === "play" && (
        <div className="relative" style={{ width: 0, height: 0 }}>
          {/* Logo (draws itself small, then slides to the middle and grows) */}
          <motion.div
            className="absolute"
            style={{ width: LOGO_PX, height: LOGO_PX, left: -half, top: logoCY - half }}
            animate={ending ? { y: -70 - logoCY, scale: 2.3 } : { y: 0, scale: 1 }}
            transition={slide}
          >
            <img
              src={LOGO}
              alt=""
              className="absolute inset-0 w-full h-full"
              style={{ opacity: showPhoto ? 1 : 0, transition: "opacity 0.7s ease" }}
            />
            <canvas ref={logoLineRef} className="absolute inset-0 w-full h-full" />
          </motion.div>

          {/* The tank: its own light goes out at the end */}
          <motion.div
            className="absolute"
            style={{ width: size.w, height: size.h, left: -size.w / 2, top: tankCY - size.h / 2 }}
            animate={ending ? { opacity: 0, filter: "brightness(0.2)" } : { opacity: 1, filter: "brightness(1)" }}
            transition={{ duration: 0.65, ease: "easeIn" }}
          >
            <canvas ref={colourRef} className="absolute inset-0 w-full h-full" />
            <img
              src={PHOTO}
              alt=""
              className="absolute inset-0 w-full h-full object-contain"
              style={{ opacity: showPhoto ? 1 : 0, transition: "opacity 0.7s ease" }}
            />
            <canvas ref={lineRef} className="absolute inset-0 w-full h-full" />
          </motion.div>

          {/* Name (fades in under the tank, then slides up to meet the logo) */}
          <motion.div
            className="absolute text-center"
            style={{ width: 320, left: -160, top: textCY - TEXT_H / 2, height: TEXT_H }}
            animate={ending ? { y: 52 - textCY } : { y: 0 }}
            transition={slide}
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={showText ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.8 }}
            >
              <p className="font-serif text-white text-3xl font-light">
                Aquatic <span className="text-primary font-semibold">Emerald</span>
              </p>
              <p className="ae-eyebrow mt-3">Scaping a slice of nature</p>
            </motion.div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
