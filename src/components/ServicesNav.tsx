"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/services", label: "Our services" },
  { href: "/services/consultation", label: "Consultation" },
  { href: "/services/booking", label: "Book a visit" },
  { href: "/services/faq", label: "FAQ" },
];

/** Tab bar shared by the services pages. */
export default function ServicesNav() {
  const path = usePathname();
  return (
    <nav aria-label="Services" className="mb-10 -mx-1 flex gap-1 overflow-x-auto pb-1">
      {TABS.map((t) => {
        const active = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`whitespace-nowrap rounded-full border px-5 py-2 text-sm transition-colors ${active ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
