"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { SERVICES } from "@/lib/services";
import { getWhatsAppUrl } from "@/lib/socialLinks";
import ServicesNav from "./ServicesNav";

export default function ServicesClient({ whatsapp }: { whatsapp?: string }) {
  const enquireHref = whatsapp ? getWhatsAppUrl(whatsapp) : "/contact";
  const external = !!whatsapp;

  return (
    <div className="ae-glow">
      <div className="pt-24 pb-24 px-4 max-w-6xl mx-auto">
        <ServicesNav />
        <motion.div
          className="mb-16 max-w-3xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <p className="ae-eyebrow mb-4">Scaping a slice of nature</p>
          <h1 className="font-serif text-5xl sm:text-7xl font-light leading-[1.02] mb-6">
            Services
          </h1>
          <p className="text-muted-foreground text-lg font-light leading-relaxed">
            From a single desktop tank to a statement piece for your venue, we
            design, build and look after living aquascapes across Sydney&apos;s
            Hills District.
          </p>
        </motion.div>

        <div className="space-y-6">
          {SERVICES.map((s, i) => (
            <motion.article
              key={s.id}
              id={s.id}
              className="group relative grid md:grid-cols-[auto_1fr_auto] gap-6 md:gap-10 items-start rounded-3xl border border-border bg-card/70 p-7 sm:p-10 overflow-hidden transition-colors hover:border-primary/50"
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            >
              <div
                className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                style={{
                  background:
                    "radial-gradient(closest-side, rgba(4,135,95,0.22), transparent)",
                }}
              />

              <div className="relative font-serif text-6xl sm:text-7xl font-light text-primary/70 leading-none md:w-24">
                {String(i + 1).padStart(2, "0")}
              </div>

              <div className="relative">
                <h2 className="font-serif text-3xl sm:text-4xl font-medium mb-2">
                  {s.title}
                </h2>
                <p className="ae-eyebrow mb-4" style={{ letterSpacing: "0.2em" }}>
                  {s.tagline}
                </p>
                <p className="text-muted-foreground font-light leading-relaxed max-w-2xl">
                  {s.description}
                </p>
                <ul className="mt-5 grid sm:grid-cols-3 gap-x-6 gap-y-2">
                  {s.includes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-foreground/90"
                    >
                      <Check className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {s.image ? (
                <img
                  src={s.image}
                  alt={s.title}
                  loading="lazy"
                  className="relative w-full md:w-56 aspect-[4/3] object-cover rounded-2xl"
                />
              ) : (
                <div className="hidden md:block w-0" />
              )}
            </motion.article>
          ))}
        </div>

        <div className="mt-20 text-center">
          <h2 className="font-serif text-3xl sm:text-5xl font-light mb-4">
            Let&apos;s plan <em className="text-primary font-medium">yours</em>
          </h2>
          <p className="text-muted-foreground font-light mb-8">
            Tell us about your space and we&apos;ll come back with ideas.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {external ? (
              <a
                href={enquireHref}
                target="_blank"
                rel="noopener noreferrer"
                className="ae-btn ae-cta inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-full text-sm font-semibold tracking-wide"
              >
                Enquire on WhatsApp <ChevronRight className="w-4 h-4" />
              </a>
            ) : (
              <Link
                href="/contact"
                className="ae-btn ae-cta inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-full text-sm font-semibold tracking-wide"
              >
                Get in touch <ChevronRight className="w-4 h-4" />
              </Link>
            )}
            <Link
              href="/gallery"
              className="ae-btn inline-flex items-center gap-2 px-8 py-4 border border-primary/60 text-primary rounded-full text-sm font-medium"
            >
              See our work
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
