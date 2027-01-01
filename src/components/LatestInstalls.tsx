"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight } from "lucide-react";
import type { GalleryItem } from "@/lib/dataService";

export default function LatestInstalls({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) return null;

  return (
    <section className="py-24 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-14">
        <p className="ae-eyebrow mb-4">Recent work</p>
        <h2 className="font-serif text-4xl sm:text-6xl font-light">
          Latest <em className="text-primary font-medium">installations</em>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {items.map((item, i) => {
          const cover = item.images?.[0] || item.image_url;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.75, delay: i * 0.12, ease: "easeOut" }}
              className={i === 1 ? "md:mt-12" : ""}
            >
              <Link
                href="/gallery"
                className="group relative block overflow-hidden rounded-3xl border border-border aspect-[4/5] bg-card"
              >
                <img
                  src={cover}
                  alt={item.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="ae-eyebrow mb-2">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="font-serif text-2xl text-white font-medium leading-snug">
                    {item.title}
                  </h3>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="text-center mt-14">
        <Link
          href="/gallery"
          className="ae-btn inline-flex items-center gap-2 px-8 py-4 border border-primary/60 text-primary rounded-full text-sm font-medium hover:bg-primary hover:text-primary-foreground"
        >
          View full gallery <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
