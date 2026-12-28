"use client";

import { useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { motion } from "motion/react";

/**
 * "Switch on the light" section. The tank starts dark; one click brings it to
 * life. If a clip exists at /tank-light.mp4 (filmed from the dark state to the
 * lit state) it plays on click; otherwise the photo itself lights up.
 */
export default function LightSwitch({ photo }: { photo: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [lit, setLit] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const toggle = () => {
    const video = videoRef.current;
    if (!lit) {
      setLit(true);
      if (videoReady && video) {
        video.currentTime = 0;
        void video.play().catch(() => {});
      }
    } else {
      setLit(false);
      if (video) {
        video.pause();
        video.currentTime = 0;
      }
    }
  };

  return (
    <section className="relative overflow-hidden bg-black h-[78vh] min-h-[520px]">
      {/* Photo version: dark until lit */}
      <img
        src={photo}
        alt="Planted aquascape lit up"
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          filter: lit
            ? "brightness(1) saturate(1.15)"
            : "brightness(0.07) saturate(0.2)",
          transition: "filter 2.4s ease",
        }}
      />

      {/* Video version: the first frame is the dark tank */}
      <video
        ref={videoRef}
        src="/tank-light.mp4"
        muted
        playsInline
        preload="auto"
        onLoadedData={() => setVideoReady(true)}
        onError={() => setVideoReady(false)}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ opacity: videoReady ? 1 : 0 }}
      />

      {/* Light bloom while it switches on */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 20%, rgba(52,211,153,0.22), transparent 70%)",
          opacity: lit ? 1 : 0,
          transition: "opacity 2.4s ease",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/60 pointer-events-none" />

      <div className="relative z-10 h-full flex flex-col items-center justify-between text-center px-6 py-14 sm:py-16">
        <motion.p
          className="ae-eyebrow"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          Scaping a slice of nature
        </motion.p>

        <button
          type="button"
          onClick={toggle}
          aria-pressed={lit}
          aria-label={lit ? "Switch the tank light off" : "Switch the tank light on"}
          className="group relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
        >
          {!lit && (
            <span className="ae-pulse-ring absolute inset-0 rounded-full border border-primary" />
          )}
          <span
            className={`ae-btn relative flex items-center gap-3 px-7 py-4 rounded-full border text-sm font-semibold tracking-wide backdrop-blur-sm ${
              lit
                ? "bg-black/40 border-white/25 text-white/80"
                : "bg-primary/90 border-primary text-primary-foreground"
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            {lit ? "Switch off" : "Switch on the light"}
          </span>
        </button>

        <div className="max-w-2xl">
          <motion.h2
            className="font-serif text-3xl sm:text-5xl text-white font-light leading-tight"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            All works we create blossom with{" "}
            <em className="text-primary font-medium">colour</em> and life.
          </motion.h2>
        </div>
      </div>
    </section>
  );
}
