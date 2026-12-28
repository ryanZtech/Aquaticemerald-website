"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

/**
 * First-visit intro: a line drawing of the tank is "sketched" onto black,
 * gets more detailed and then fills with colour until it becomes the real
 * photo. The line art is generated in the visitor's browser from the photo
 * itself (edge detection on a canvas), so no extra image files are needed.
 *
 * Plays on every visit (every full page load), about 2.5 seconds. Skipped only
 * for visitors whose device asks for reduced motion. A CSS rule in theme.css
 * removes it after 9s if anything goes wrong.
 */

const PHOTO = "/hero-1600.webp";

type Layer = { threshold: number; color: [number, number, number]; gain: number };

// Bold outline first, then mid detail, then fine detail in emerald.
const LAYERS: Layer[] = [
  { threshold: 150, color: [235, 245, 238], gain: 2.2 },
  { threshold: 70, color: [200, 235, 215], gain: 2.6 },
  { threshold: 30, color: [52, 211, 153], gain: 3.2 },
];

function drawLineLayers(img: HTMLImageElement, canvases: HTMLCanvasElement[]) {
  const w = 900;
  const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const wctx = work.getContext("2d", { willReadFrequently: true });
  if (!wctx) return;
  wctx.drawImage(img, 0, 0, w, h);
  const src = wctx.getImageData(0, 0, w, h).data;

  // Greyscale, then a light 3x3 blur so grain and tiny specks don't become lines.
  const grey = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    grey[i] = src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114;
  }
  const blur = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) sum += grey[(y + dy) * w + (x + dx)];
      }
      blur[y * w + x] = sum / 9;
    }
  }

  // Sobel edge strength.
  const mag = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -blur[i - w - 1] - 2 * blur[i - 1] - blur[i + w - 1] +
        blur[i - w + 1] + 2 * blur[i + 1] + blur[i + w + 1];
      const gy =
        -blur[i - w - 1] - 2 * blur[i - w] - blur[i - w + 1] +
        blur[i + w - 1] + 2 * blur[i + w] + blur[i + w + 1];
      mag[i] = Math.sqrt(gx * gx + gy * gy);
    }
  }

  canvases.forEach((canvas, n) => {
    const layer = LAYERS[n];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const out = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const m = mag[i];
      if (m > layer.threshold) {
        const a = Math.min(255, (m - layer.threshold) * layer.gain);
        out.data[i * 4] = layer.color[0];
        out.data[i * 4 + 1] = layer.color[1];
        out.data[i * 4 + 2] = layer.color[2];
        out.data[i * 4 + 3] = a;
      }
    }
    ctx.putImageData(out, 0, 0);
  });
}

export default function IntroLoader() {
  const [active, setActive] = useState(false);
  const [stage, setStage] = useState(0);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([null, null, null]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const img = new Image();

    img.onload = () => {
      if (cancelled) return;
      setActive(true);
      // Wait one frame so the canvases exist before we draw into them.
      requestAnimationFrame(() => {
        if (cancelled) return;
        const canvases = canvasRefs.current.filter(
          (c): c is HTMLCanvasElement => !!c,
        );
        if (canvases.length === LAYERS.length) {
          try {
            drawLineLayers(img, canvases);
          } catch {
            // If edge detection fails the photo simply fades in instead.
          }
        }
        timers.push(setTimeout(() => setStage(1), 80)); // bold outline
        timers.push(setTimeout(() => setStage(2), 500)); // more detail
        timers.push(setTimeout(() => setStage(3), 900)); // fine detail
        timers.push(setTimeout(() => setStage(4), 1300)); // colour + real photo
        timers.push(setTimeout(() => setStage(5), 2000)); // fade away
        timers.push(setTimeout(() => setActive(false), 2600));
      });
    };
    // If the photo can't load, skip the intro quietly.
    img.onerror = () => {};
    img.src = PHOTO;

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  if (!active) return null;

  const reveal = { clipPath: "inset(0 0% 0 0)" };
  const hidden = { clipPath: "inset(0 100% 0 0)" };

  return (
    <motion.div
      aria-hidden="true"
      className="ae-intro fixed inset-0 z-[200] bg-[#0a0c0b] overflow-hidden"
      initial={{ opacity: 1 }}
      animate={{ opacity: stage >= 5 ? 0 : 1 }}
      transition={{ duration: 0.55, ease: "easeInOut" }}
      style={{ pointerEvents: stage >= 5 ? "none" : "auto" }}
    >
      {/* Line drawing layers, each "drawn" left to right. */}
      {LAYERS.map((_, n) => (
        <motion.div
          key={n}
          className="absolute inset-0"
          initial={hidden}
          animate={stage >= n + 1 ? reveal : hidden}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          style={{ opacity: stage >= 4 ? 0.35 : 1 }}
        >
          <canvas
            ref={(el) => {
              canvasRefs.current[n] = el;
            }}
            className="w-full h-full object-cover"
          />
        </motion.div>
      ))}

      {/* The real photo arrives last, colour first, then sharp. */}
      <motion.img
        src={PHOTO}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        initial={{ opacity: 0, filter: "blur(10px) saturate(0.4)" }}
        animate={
          stage >= 4
            ? { opacity: 1, filter: "blur(0px) saturate(1)" }
            : { opacity: 0, filter: "blur(10px) saturate(0.4)" }
        }
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />

      <motion.div
        className="absolute inset-x-0 bottom-[12%] text-center px-4"
        initial={{ opacity: 0, y: 12 }}
        animate={stage >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        transition={{ duration: 0.8 }}
      >
        <p className="font-serif text-white text-3xl sm:text-4xl font-light">
          Aquatic <span className="text-primary font-semibold">Emerald</span>
        </p>
        <p className="ae-eyebrow mt-3">Scaping a slice of nature</p>
      </motion.div>
    </motion.div>
  );
}
