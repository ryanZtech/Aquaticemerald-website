"use client";

/** Two slow moving water waves used as a section edge. */
export default function WaveDivider({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-16 w-full overflow-hidden ${flip ? "rotate-180" : ""} ${className}`}>
      <svg className="absolute bottom-0 left-0 h-full w-[200%] animate-[ae-wave_16s_linear_infinite]" viewBox="0 0 2400 100" preserveAspectRatio="none">
        <path d="M0 55 C 200 20, 400 90, 600 55 S 1000 20, 1200 55 S 1600 90, 1800 55 S 2200 20, 2400 55 V100 H0Z" fill="rgba(60,220,160,0.10)" />
      </svg>
      <svg className="absolute bottom-0 left-0 h-[70%] w-[200%] animate-[ae-wave_11s_linear_infinite_reverse]" viewBox="0 0 2400 100" preserveAspectRatio="none">
        <path d="M0 60 C 200 90, 400 30, 600 60 S 1000 90, 1200 60 S 1600 30, 1800 60 S 2200 90, 2400 60 V100 H0Z" fill="rgba(60,220,160,0.16)" />
      </svg>
    </div>
  );
}
