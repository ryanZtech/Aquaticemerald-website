"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Check, CalendarDays } from "lucide-react";
import ServicesNav from "./ServicesNav";
import { BOOKING_PACKAGES, BOOKING_SERVICES, BOOKING_WINDOWS, visitDates } from "@/lib/bookingOptions";

const input = "w-full rounded-xl border border-input bg-transparent px-4 py-3 text-sm outline-none transition-colors focus:border-primary";
const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
const isoTomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export default function BookingClient({ whatsapp }: { whatsapp?: string }) {
  const [serviceId, setServiceId] = useState<string>(BOOKING_SERVICES[0].id);
  const [packageId, setPackageId] = useState<string>(BOOKING_PACKAGES[0].id);
  const [startDate, setStartDate] = useState("");
  const [timeWindow, setTimeWindow] = useState<string>(BOOKING_WINDOWS[0].id);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [suburb, setSuburb] = useState("");
  const [tankSize, setTankSize] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [blocked, setBlocked] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [result, setResult] = useState<{ ref: string; dates: string[]; service: string; package: string; window: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/bookings/blocked").then((r) => r.json()).then((rows: { day: string; reason: string | null }[]) => {
      if (Array.isArray(rows)) setBlocked(Object.fromEntries(rows.map((r) => [r.day, r.reason || "Unavailable"])));
    }).catch(() => {});
  }, []);

  const pack = BOOKING_PACKAGES.find((p) => p.id === packageId)!;
  const dates = useMemo(() => (startDate ? visitDates(startDate, pack.intervalDays, pack.visits) : []), [startDate, pack]);
  const startBlocked = startDate && blocked[startDate];
  const clashes = dates.filter((d) => blocked[d]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!startDate) return setError("Please choose a start date.");
    if (startBlocked) return setError("That day is not available. Please pick another.");
    setState("sending");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId, packageId, startDate, timeWindow, name, phone, email, suburb, tankSize, notes, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setResult(data);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  };

  if (state === "done" && result) {
    const text = `Hi Aquatic Emerald! I just requested a booking (${result.ref}): ${result.service}, ${result.package}, starting ${fmt(result.dates[0])}, ${result.window}. Please confirm when you can.`;
    const href = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : null;
    return (
      <div className="ae-glow"><div className="pt-24 pb-24 px-4 max-w-2xl mx-auto">
        <ServicesNav />
        <div className="rounded-3xl border border-primary/40 bg-primary/10 p-8 text-center">
          <Check className="mx-auto mb-3 h-8 w-8 text-primary" />
          <h1 className="font-serif text-3xl mb-2">Booking requested</h1>
          <p className="text-muted-foreground font-light mb-4">Reference <strong className="text-foreground">{result.ref}</strong></p>
          <ul className="mb-6 space-y-1 text-sm">{result.dates.map((d) => <li key={d}>{fmt(d)} · {result.window}</li>)}</ul>
          <p className="mb-6 rounded-xl border border-primary/30 bg-black/20 px-4 py-3 text-sm">
            <strong className="text-primary">Important:</strong> your booking is not confirmed until we reply on WhatsApp. Please message us now to lock it in.
          </p>
          {href && <a href={href} target="_blank" rel="noopener noreferrer" className="ae-btn ae-cta inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground"><MessageCircle className="h-4 w-4" /> Confirm on WhatsApp</a>}
        </div>
      </div></div>
    );
  }

  return (
    <div className="ae-glow">
      <div className="pt-24 pb-24 px-4 max-w-3xl mx-auto">
        <ServicesNav />
        <p className="ae-eyebrow mb-4">Tank care, done for you</p>
        <h1 className="font-serif text-5xl sm:text-6xl font-light leading-[1.05] mb-5">Book a <em className="text-primary font-medium">visit</em></h1>
        <p className="text-muted-foreground font-light leading-relaxed mb-10 max-w-2xl">
          Pick a service and a day. For ongoing care choose a weekly or fortnightly package and we will set every visit up in one go. We confirm each booking with you on WhatsApp.
        </p>

        <form onSubmit={submit} className="space-y-9">
          <fieldset>
            <legend className="mb-3 text-sm font-medium">1. What do you need?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {BOOKING_SERVICES.map((s) => (
                <button type="button" key={s.id} onClick={() => setServiceId(s.id)} className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${serviceId === s.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}>
                  <span className="block font-medium">{s.label}</span>
                  <span className="block text-xs text-muted-foreground font-light mt-1">{s.blurb}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-medium">2. One visit or a package?</legend>
            <div className="flex flex-wrap gap-2">
              {BOOKING_PACKAGES.map((p) => (
                <button type="button" key={p.id} onClick={() => setPackageId(p.id)} className={`rounded-full border px-5 py-2.5 text-sm transition-colors cursor-pointer ${packageId === p.id ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-medium">3. When should we start?</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">{pack.visits > 1 ? "First visit" : "Day"}</span>
                <input type="date" min={isoTomorrow()} className={input} value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></label>
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Time of day</span>
                <select className={input} value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)}>
                  {BOOKING_WINDOWS.map((w) => <option key={w.id} value={w.id} className="bg-background">{w.label}</option>)}
                </select></label>
            </div>
            {startBlocked && <p className="mt-2 text-sm text-red-400">That day is not available ({blocked[startDate]}). Please pick another.</p>}
            {dates.length > 0 && !startBlocked && (
              <div className="mt-4 rounded-2xl border border-border bg-card/60 p-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-medium"><CalendarDays className="h-4 w-4 text-primary" /> Your {dates.length === 1 ? "visit" : `${dates.length} visits`}</p>
                <div className="flex flex-wrap gap-2">{dates.map((d) => <span key={d} className={`rounded-full border px-3 py-1 text-xs ${blocked[d] ? "border-red-500/50 text-red-300" : "border-primary/40 text-primary"}`}>{fmt(d)}</span>)}</div>
                {clashes.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Some dates are marked unavailable. We will sort a nearby day with you on WhatsApp.</p>}
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-medium">4. About you</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Name</span><input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Mobile (for WhatsApp)</span><input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" /></label>
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Email (optional)</span><input type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Suburb</span><input className={input} value={suburb} onChange={(e) => setSuburb(e.target.value)} autoComplete="address-level2" /></label>
              <label className="block text-sm sm:col-span-2"><span className="mb-1.5 block text-muted-foreground">Tank size (e.g. 60cm, 120L)</span><input className={input} value={tankSize} onChange={(e) => setTankSize(e.target.value)} /></label>
              <label className="block text-sm sm:col-span-2"><span className="mb-1.5 block text-muted-foreground">Anything we should know? (optional)</span><textarea className={`${input} min-h-24`} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            </div>
          </fieldset>

          <input className="hidden" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden="true" />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div>
            <button disabled={state === "sending"} className="ae-btn ae-cta inline-flex items-center gap-2 rounded-full bg-primary px-9 py-4 text-sm font-semibold text-primary-foreground cursor-pointer disabled:opacity-60">
              {state === "sending" ? "Sending…" : "Request this booking"}
            </button>
            <p className="mt-3 text-xs text-muted-foreground font-light">Not confirmed until we reply on WhatsApp. We will quote the price when we confirm.</p>
          </div>
        </form>
      </div>
    </div>
  );
}
