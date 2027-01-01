"use client";

import { motion } from "motion/react";

// Where the button leads: the shop's Google review form.
export const GOOGLE_REVIEW_URL = "https://g.page/r/CehkcKt5uw6QEAE/review";

/**
 * Small floating "Google reviews" button that sits above the discount button.
 * At rest it is a round icon; on hover (or keyboard focus) it grows into a pill
 * with two short lines of text to the left of the icon.
 *
 * The "G" is Google's own four-colour mark, left unaltered as Google's brand
 * rules ask.
 */
export default function GoogleReviewsButton() {
  return (
    <motion.a
      href={GOOGLE_REVIEW_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Read or write Google reviews"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2, duration: 0.6, ease: "easeOut" }}
      className="ae-google group fixed right-6 z-40 flex h-14 w-14 items-center justify-end overflow-hidden rounded-full border border-border bg-card/95 shadow-xl backdrop-blur-md transition-[width,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:w-[12.75rem] focus-visible:w-[12.75rem] hover:border-primary/60 hover:shadow-[0_10px_30px_-10px_rgba(255,255,255,0.25)]"
    >
      <span
        className="pointer-events-none absolute left-5 whitespace-nowrap text-left text-[11px] font-medium leading-tight tracking-wide text-foreground opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:delay-150 group-focus-visible:opacity-100"
      >
        Read or write
        <br />
        Google reviews
      </span>
      <span className="flex h-14 w-14 flex-none items-center justify-center">
        <svg viewBox="0 0 48 48" className="h-6 w-6" aria-hidden="true">
          <path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z" />
          <path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z" />
          <path fill="#FBBC05" d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34A21.99 21.99 0 0 0 2 24c0 3.55.85 6.91 2.34 9.88l7.35-5.7z" />
          <path fill="#EA4335" d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z" />
        </svg>
      </span>
    </motion.a>
  );
}
