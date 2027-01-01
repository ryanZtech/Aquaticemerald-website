"use client";

import { useEffect, useRef } from "react";

/** A hairline emerald bar under the navbar showing how far down the page you are. */
export default function ScrollProgress({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollHeight - el.clientHeight;
      const p = max > 0 ? el.scrollTop / max : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [target]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed left-0 right-0 top-16 z-40 h-[2px]">
      <div ref={bar} className="h-full origin-left bg-primary shadow-[0_0_10px_rgba(60,220,160,0.7)]" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
