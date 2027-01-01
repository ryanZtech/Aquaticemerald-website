"use client";

import { useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { motion } from "motion/react";

type Phase = "off" | "turningOn" | "on" | "turningOff";

/**
 * A small framed tank in the middle of a matte black section.
 * Clips (put them in /public):
 *   /tank-on.mp4  - light off silhouette, then the light switching on (~4s)
 *   /tank-off.mp4 - the light switching off (~4s)
 * Until the clips exist, the photo lights up instead.
 */
export default function LightSwitch(_props: { photo?: string }) {
  const onRef = useRef<HTMLVideoElement>(null);
  const offRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("off");
  const [onReady, setOnReady] = useState(false);
  const [offReady, setOffReady] = useState(false);

  const busy = phase === "turningOn" || phase === "turningOff";
  const lit = phase === "on" || phase === "turningOn";

  const toggle = () => {
    if (busy) return;
    if (phase === "off") {
      if (onReady && onRef.current) {
        setPhase("turningOn");
        onRef.current.currentTime = 0;
        void onRef.current.play().catch(() => setPhase("on"));
      } else {
        setPhase("on");
      }
    } else {
      if (offReady && offRef.current) {
        setPhase("turningOff");
        offRef.current.currentTime = 0;
        void offRef.current.play().catch(() => setPhase("off"));
      } else {
        setPhase("off");
      }
    }
  };

  return (
    <section className="relative bg-[#0a0c0b] py-20 sm:py-28 px-4">
      <div className="max-w-2xl mx-auto text-center">
        <motion.p
          className="ae-eyebrow mb-4"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          Scaping a slice of nature
        </motion.p>
        <motion.h2
          className="font-serif text-3xl sm:text-5xl font-light leading-tight mb-10"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          All works we create blossom with{" "}
          <em className="text-primary font-medium">colour</em> and life.
        </motion.h2>

        {/* The tank: small, centred, matte black all around */}
        <div className="relative mx-auto w-full max-w-lg aspect-[1280/1188]">
          <div
            className="pointer-events-none absolute -inset-10 rounded-full"
            style={{
              background:
                "radial-gradient(closest-side, rgba(4,135,95,0.28), transparent)",
              opacity: lit ? 1 : 0,
              transition: "opacity 1.8s ease",
            }}
          />
          <div className="relative w-full h-full">
            {/* Photo stand-in until the clips are uploaded */}
            <img
              src="/tank-cutout.webp"
              alt="Planted aquascape"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-contain"
              style={{
                opacity: onReady ? 0 : 1,
                filter: lit
                  ? "brightness(1) saturate(1.15)"
                  : "brightness(0.18) saturate(0.3)",
                transition: "filter 2s ease",
              }}
            />
            <video
              ref={onRef}
              src="/tank-on.mp4"
              muted
              playsInline
              preload="auto"
              onLoadedData={() => setOnReady(true)}
              onError={() => setOnReady(false)}
              onEnded={() => setPhase("on")}
              className="absolute inset-0 w-full h-full object-contain"
              style={{ mixBlendMode: "lighten", opacity: onReady && phase !== "turningOff" ? 1 : 0 }}
            />
            <video
              ref={offRef}
              src="/tank-off.mp4"
              muted
              playsInline
              preload="auto"
              onLoadedData={() => setOffReady(true)}
              onError={() => setOffReady(false)}
              onEnded={() => {
                setPhase("off");
                if (onRef.current) onRef.current.currentTime = 0;
              }}
              className="absolute inset-0 w-full h-full object-contain"
              style={{ mixBlendMode: "lighten", opacity: phase === "turningOff" ? 1 : 0 }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={phase === "on" || phase === "turningOn"}
          aria-label={lit ? "Switch the tank light off" : "Switch the tank light on"}
          className="group relative mt-10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full disabled:cursor-wait"
        >
          {phase === "off" && (
            <span className="ae-pulse-ring absolute inset-0 rounded-full border border-primary" />
          )}
          <span
            className={`ae-btn relative flex items-center gap-3 px-7 py-4 rounded-full border text-sm font-semibold tracking-wide ${
              phase === "off"
                ? "bg-primary border-primary text-primary-foreground"
                : "bg-transparent border-white/25 text-white/80"
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            {phase === "on" ? "Switch off" : phase === "off" ? "Switch on the light" : "..."}
          </span>
        </button>
      </div>
    </section>
  );
}
