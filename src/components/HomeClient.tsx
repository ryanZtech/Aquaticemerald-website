"use client";

import Link from "next/link";
import { Product } from "@/lib/staticData";
import {
  ChevronRight,
  Sprout,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { motion } from "motion/react";
import PromoPopup from "./PromoPopup";
import LightSwitch from "./LightSwitch";
import LatestInstalls from "./LatestInstalls";
import ShoppableTank from "./ShoppableTank";
import Bubbles from "./fx/Bubbles";
import LogoAssemble from "./fx/LogoAssemble";
import WaveDivider from "./fx/WaveDivider";
import { Reveal, WordReveal } from "./fx/Reveal";
import { SERVICES } from "@/lib/services";
import type { GalleryItem } from "@/lib/dataService";

interface HomeClientProps {
  products: Product[];
  settings: Record<string, string>;
  installs: GalleryItem[];
}

export default function HomeClient({ products, settings, installs }: HomeClientProps) {
  
  const featured = products.filter((p) => p.variants.length > 0).slice(0, 4);

  const configuredHero = settings.hero_image || "/hero.png";
  const configuredScene = settings.scene_image || "/front1.png";
  const heroLocal = /^(?:https?:\/\/(?:www\.)?aquaticemerald\.com)?\/hero\.png$/i.test(configuredHero);
  const sceneLocal = /^(?:https?:\/\/(?:www\.)?aquaticemerald\.com)?\/front1\.png$/i.test(configuredScene);
  const heroImg = heroLocal ? "/hero-1600.webp" : configuredHero;
  const sceneImg = sceneLocal ? "/front1-1600.webp" : configuredScene;

  return (
    <div>
      {/* Promo Popup */}
      <PromoPopup />
      
      {}
      <section className="relative h-[calc(100vh-4rem)] min-h-[560px] flex items-center justify-center overflow-hidden bg-black">
        {heroImg ? (
          <img
            src={heroImg}
            srcSet={heroLocal ? "/hero-800.webp 800w, /hero-1600.webp 1600w, /hero-2400.webp 2400w" : undefined}
            sizes="100vw"
            width={2930}
            height={1443}
            fetchPriority="high"
            alt="Lush Nature Aquarium aquascape with dense green plants"
            className="absolute inset-0 w-full h-full object-cover scale-[1.03] opacity-80"
          />
        ) : (
          <div className="absolute inset-0 bg-secondary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/80" />
        <Bubbles />
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="relative z-10 text-center px-4 max-w-3xl mx-auto"
        >
          <p className="ae-eyebrow mb-6">Scaping a slice of nature</p>
          <h1 className="font-serif text-[clamp(3.2rem,10vw,7rem)] font-light text-white leading-[1.02] mb-6">
            Aquatic
            <br />
            <em className="not-italic text-primary font-semibold">
              Emerald
            </em>
          </h1>
          <p className="text-base sm:text-lg text-white/75 font-light max-w-xl mx-auto mb-10 leading-relaxed">
            Custom planted aquascapes, designed, built and cared for. Plus
            home-grown plants, shrimp &amp; snails for the discerning freshwater
            aquarist.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/services"
              className="ae-btn ae-cta inline-block px-8 py-4 bg-primary text-primary-foreground rounded-full text-sm font-semibold tracking-wide"
            >
              Custom Aquascapes
            </Link>
            <Link
              href="/products"
              className="ae-btn inline-block px-8 py-4 border border-white/40 text-white rounded-full text-sm font-medium tracking-wide backdrop-blur-sm hover:bg-white/10"
            >
              Plants &amp; Livestock
            </Link>
          </div>
        </motion.div>
      </section>

      <LightSwitch photo={heroImg} />

      <ShoppableTank />

      <section className="py-24 px-4 max-w-7xl mx-auto ae-glow">
        <div className="text-center mb-14">
          <p className="ae-eyebrow mb-4">What we do</p>
          <h2 className="font-serif text-4xl sm:text-6xl font-light">
            <WordReveal text="Our services" emphasis="services" />
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES.slice(0, 4).map((svc, i) => (
            <motion.div
              key={svc.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: "easeOut" }}
            >
              <Link
                href={`/services#${svc.id}`}
                className="group flex h-full flex-col rounded-3xl border border-border bg-card/70 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50"
              >
                <span className="font-serif text-5xl font-light text-primary/70 mb-6">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-serif text-2xl font-medium mb-2">
                  {svc.title}
                </h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed flex-grow">
                  {svc.tagline}
                </p>
                <span className="mt-6 inline-flex items-center gap-1 text-sm text-primary">
                  Learn more
                  <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link
            href="/services"
            className="ae-btn inline-flex items-center gap-2 px-8 py-4 border border-primary/60 text-primary rounded-full text-sm font-medium hover:bg-primary hover:text-primary-foreground"
          >
            All services <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <LatestInstalls items={installs} />

      {/* Brand moment: the logo assembles itself */}
      <section className="relative overflow-hidden bg-[#0a0c0b] py-24 sm:py-32 px-4">
        <WaveDivider className="absolute top-0 left-0" flip />
        <LogoAssemble />
      </section>

      {}
      <section className="py-24 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-serif text-4xl sm:text-5xl font-medium">
            Current Availability
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((p, i) => (
            <Link
              key={p.id}
              href={`/products/${p.slug}`}
              className="group text-left bg-card border border-border rounded-2xl overflow-hidden transition-colors flex flex-col"
            >
              <div className="relative h-52 overflow-hidden bg-muted flex-shrink-0">
                {p.img ? (
                  <img
                    src={p.img}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    No Image
                  </div>
                )}
                <div className="absolute top-3 left-3 bg-black/50 backdrop-blur-sm text-white text-[10px] font-semibold tracking-widest uppercase px-2.5 py-1 rounded-full">
                  {p.category}
                </div>
              </div>
              <div className="p-5 flex-grow flex flex-col">
                <h3 className="font-serif font-medium text-base mb-1.5">
                  {p.name}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3 leading-relaxed flex-grow">
                  {p.description}
                </p>
                <p className="text-primary font-semibold text-sm mt-auto">
                  from ${Math.min(...p.variants.map((v) => v.price))}
                </p>
              </div>
            </Link>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link
            href="/products"
            className="ae-btn inline-flex items-center gap-2 px-7 py-3.5 border border-primary text-primary rounded-full text-sm font-medium hover:bg-primary hover:text-primary-foreground"
          >
            View All Products <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {}
      <section className="relative h-60 sm:h-96 overflow-hidden bg-black">
        {sceneImg ? (
          <img
            src={sceneImg}
            srcSet={sceneLocal ? "/front1-800.webp 800w, /front1-1600.webp 1600w, /front1-2400.webp 2400w" : undefined}
            sizes="100vw"
            width={4032}
            height={1945}
            loading="lazy"
            alt="Curved aquarium filled with vibrant aquatic plants and moss"
            className="w-full h-full object-cover opacity-70"
          />
        ) : (
          <div className="w-full h-full bg-secondary opacity-30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent flex items-center">
          <div className="px-8 sm:px-16 max-w-lg">
            <h2 className="font-serif text-3xl sm:text-5xl text-white font-light leading-tight mb-3">
              Build your
              <br />
              <em className="not-italic text-primary font-semibold">
                living
              </em>{" "}
              world
            </h2>
            <p className="text-white/65 text-sm leading-relaxed">
              Every specimen we sell is healthy, thriving, and ready to
              transform your aquarium into a Nature Aquarium masterpiece.
            </p>
          </div>
        </div>
      </section>

      {}
      <section className="py-24 px-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">
          {[
            {
              Icon: Sprout,
              title: "Home-Grown Quality",
              desc: "Every plant, shrimp and snail is propagated from thriving personal tanks: healthy, pest-free specimens adapted to local water conditions.",
            },
            {
              Icon: MapPin,
              title: "Convenient Pickup",
              desc: "Choose a pickup location and an available time window across the Hills District at checkout.",
            },
            {
              Icon: MessageCircle,
              title: "WhatsApp Orders",
              desc: "Simple, direct ordering via WhatsApp: real-time updates from a real person, not a bot. We confirm every order personally.",
            },
          ].map((item) => (
            <div key={item.title} className="text-left">
              <h3 className="flex items-center gap-2.5 font-serif font-medium text-lg mb-2">
                <item.Icon className="w-5 h-5 text-primary flex-shrink-0" />
                {item.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed font-light">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
