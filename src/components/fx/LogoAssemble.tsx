"use client";

import { useMemo, useRef } from "react";
import { motion, useInView } from "motion/react";
import { LOGO_POLYS } from "@/components/logoLines";

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/**
 * Brand moment: the logo's facets fly in from all directions and lock together,
 * the finished logo glows and sends out ripples, then the name writes itself in.
 * Starts when scrolled into view.
 */
export default function LogoAssemble() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-20% 0px" });
  const parts = useMemo(() => {
    const r = seeded(7);
    return LOGO_POLYS.map((poly) => ({
      poly,
      dx: (r() - 0.5) * 260,
      dy: (r() - 0.5) * 260,
      rot: (r() - 0.5) * 160,
      d: r() * 0.9,
    }));
  }, []);
  const name = "AQUATIC EMERALD".split("");
  return (
    <div ref={ref} className="relative mx-auto flex flex-col items-center text-center">
      <div className="relative h-64 w-64 sm:h-80 sm:w-80">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute inset-0 rounded-full border border-primary/40"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={seen ? { scale: [0.6, 1.9], opacity: [0.5, 0] } : {}}
            transition={{ delay: 2.3 + i * 0.5, duration: 2.2, ease: "easeOut", repeat: Infinity, repeatDelay: 1.2 }}
          />
        ))}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
          {parts.map((p, i) => (
            <motion.polygon
              key={i}
              points={p.poly.map(([x, y]) => `${x},${y}`).join(" ")}
              fill="rgba(60,220,160,0.10)"
              stroke="rgba(150,255,215,0.9)"
              strokeWidth={0.35}
              strokeLinejoin="round"
              initial={{ x: p.dx, y: p.dy, rotate: p.rot, opacity: 0, scale: 0.4 }}
              animate={seen ? { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 } : {}}
              transition={{ delay: p.d, duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
          ))}
        </svg>
        <motion.img
          src="/logo.png"
          alt="Aquatic Emerald logo"
          className="absolute inset-0 h-full w-full object-contain"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={seen ? { opacity: 1, scale: 1, filter: ["drop-shadow(0 0 0px rgba(60,220,160,0))", "drop-shadow(0 0 28px rgba(60,220,160,0.55))", "drop-shadow(0 0 10px rgba(60,220,160,0.25))"] } : {}}
          transition={{ delay: 1.7, duration: 1.6, ease: "easeOut" }}
        />
      </div>
      <div className="mt-8 flex flex-wrap justify-center font-serif text-3xl sm:text-5xl font-light text-white" aria-label="Aquatic Emerald">
        {name.map((c, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className={i >= 8 ? "text-primary font-medium" : ""}
            initial={{ opacity: 0, y: 14, letterSpacing: "0.6em" }}
            animate={seen ? { opacity: 1, y: 0, letterSpacing: "0.14em" } : {}}
            transition={{ delay: 2.4 + i * 0.07, duration: 0.9, ease: "easeOut" }}
          >
            {c === " " ? "\u00A0\u00A0" : c}
          </motion.span>
        ))}
      </div>
      <motion.p
        className="ae-eyebrow mt-4"
        initial={{ opacity: 0 }}
        animate={seen ? { opacity: 1 } : {}}
        transition={{ delay: 3.9, duration: 1 }}
      >
        Scaping a slice of nature
      </motion.p>
    </div>
  );
}
