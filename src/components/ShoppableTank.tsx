"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag, MessageCircle } from "lucide-react";
import type { Hotspot } from "@/lib/shoppable";

interface PublicHotspot extends Hotspot {
  product: { slug: string; name: string; price: number | null; inStock: boolean; img?: string | null } | null;
}
interface PublicPhoto { id: number; title: string; image_url: string; hotspots: PublicHotspot[] }

/**
 * "Tap a plant": a tank photo where each plant you outlined in the admin can be
 * tapped to see its name, price and a link to buy it.
 */
export default function ShoppableTank() {
  const [photos, setPhotos] = useState<PublicPhoto[]>([]);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/shoppable")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setPhotos(d.filter((p: PublicPhoto) => p.hotspots.length > 0)))
      .catch(() => {});
  }, []);

  const photo = photos[i];
  if (!photo) return null;
  const current = photo.hotspots.find((h) => h.id === open) || null;

  return (
    <section className="py-24 px-4 bg-[#0a0c0b]">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <p className="ae-eyebrow mb-4">Shop the scape</p>
          <h2 className="font-serif text-4xl sm:text-5xl font-light">
            Tap a <em className="text-primary font-medium">plant</em>
          </h2>
          <p className="text-muted-foreground font-light mt-4">See something you love? Tap it for the name, price and where to get it.</p>
        </div>

        <div className="relative rounded-3xl overflow-hidden border border-border" onClick={() => setOpen(null)}>
          <img src={photo.image_url} alt={photo.title} className="block w-full" />
          {photo.hotspots.map((h) => {
            const active = h.id === open;
            return (
              <button
                key={h.id}
                type="button"
                aria-label={h.label}
                onClick={(e) => { e.stopPropagation(); setOpen(active ? null : h.id); }}
                className="group absolute cursor-pointer"
                style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.w}%`, height: `${h.h}%` }}
              >
                <span className={`absolute inset-0 rounded-xl border transition-all duration-300 ${active ? "border-primary bg-primary/20 opacity-100" : "border-white/70 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`} />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="ae-dot block h-3.5 w-3.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.35)]" />
                </span>
                <span className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-3 py-1 text-xs text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                  {h.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="min-h-[7.5rem] mt-5">
          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.35 }}
                className="flex flex-wrap items-center gap-5 rounded-2xl border border-primary/40 bg-card/80 p-5"
              >
                {current.product?.img && <img src={current.product.img} alt="" className="h-20 w-20 rounded-xl object-cover" />}
                <div className="flex-1 min-w-[12rem]">
                  <p className="font-serif text-2xl">{current.product?.name || current.label}</p>
                  {current.note && <p className="text-sm text-muted-foreground font-light mt-1">{current.note}</p>}
                  {current.product?.price != null && <p className="text-primary font-semibold mt-1">from ${current.product.price}</p>}
                  {current.product && !current.product.inStock && <p className="text-sm text-red-400 mt-1">Currently out of stock</p>}
                </div>
                {current.product ? (
                  <Link href={`/products/${current.product.slug}`} className="ae-btn ae-cta inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
                    <ShoppingBag className="h-4 w-4" /> {current.product.inStock ? "View & buy" : "View"}
                  </Link>
                ) : (
                  <Link href="/contact" className="ae-btn inline-flex items-center gap-2 rounded-full border border-primary/60 px-6 py-3 text-sm text-primary">
                    <MessageCircle className="h-4 w-4" /> Ask about this plant
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {photos.length > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            {photos.map((p, n) => (
              <button key={p.id} onClick={() => { setI(n); setOpen(null); }} aria-label={p.title} className={`h-2 rounded-full transition-all cursor-pointer ${n === i ? "w-8 bg-primary" : "w-2 bg-white/30"}`} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
