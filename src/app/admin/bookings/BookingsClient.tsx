"use client";

import { useEffect, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Trash2, MessageCircle, X } from "lucide-react";
import { toast } from "sonner";

interface Booking {
  id: number; ref: string; name: string; phone: string; email: string | null; suburb: string | null; tank_size: string | null;
  service_label: string; package_label: string; start_date: string; time_window: string; visit_dates: string[];
  notes: string | null; status: string; created_at: string;
}
const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
const STATUS = ["pending", "confirmed", "done", "cancelled"];

export default function BookingsClient() {
  const [rows, setRows] = useState<Booking[]>([]);
  const [blocked, setBlocked] = useState<{ day: string; reason: string | null }[]>([]);
  const [day, setDay] = useState("");
  const [reason, setReason] = useState("");

  const load = async () => {
    const r = await fetch("/api/bookings"); if (r.ok) setRows(await r.json());
    const b = await fetch("/api/bookings/blocked"); if (b.ok) setBlocked(await b.json());
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (id: number, status: string) => { await fetch(`/api/bookings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); load(); };
  const del = async (id: number) => { if (!confirm("Delete this booking?")) return; const r = await fetch(`/api/bookings/${id}`, { method: "DELETE" }); if (r.ok) load(); else toast.error("Could not delete"); };
  const block = async () => {
    if (!day) return;
    const r = await fetch("/api/bookings/blocked", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day, reason }) });
    if (r.ok) { setDay(""); setReason(""); load(); } else toast.error("Could not block that day");
  };
  const unblock = async (d: string) => { await fetch(`/api/bookings/blocked?day=${d}`, { method: "DELETE" }); load(); };

  return (
    <div>
      <h1 className="font-serif text-3xl font-light mb-2">Bookings</h1>
      <p className="text-sm text-muted-foreground mb-8 max-w-2xl">Visit requests from the Book a visit page. Message the customer on WhatsApp, then set the status to Confirmed.</p>

      <div className="bg-card border border-border rounded-2xl p-5 mb-8">
        <p className="font-medium mb-1">Days you are not available</p>
        <p className="text-xs text-muted-foreground mb-3">Customers cannot start a booking on these days.</p>
        <div className="flex flex-wrap gap-2 mb-3">
          <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="w-44" />
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="w-56" />
          <Button onClick={block} className="cursor-pointer">Block day</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {blocked.map((b) => (
            <span key={b.day} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs">
              {fmt(b.day)}{b.reason ? ` · ${b.reason}` : ""}
              <button onClick={() => unblock(b.day)} className="cursor-pointer" aria-label="Unblock"><X className="w-3 h-3" /></button>
            </span>
          ))}
          {blocked.length === 0 && <span className="text-xs text-muted-foreground">None blocked.</span>}
        </div>
      </div>

      {rows.length === 0 && <p className="text-sm text-muted-foreground">No bookings yet.</p>}
      <div className="space-y-4">
        {rows.map((b) => {
          const digits = b.phone.replace(/\D/g, "");
          const text = encodeURIComponent(`Hi ${b.name}, it's Aquatic Emerald about your booking ${b.ref}: ${b.service_label}, ${b.package_label}, starting ${fmt(b.start_date)}, ${b.time_window}.`);
          return (
            <div key={b.id} className={`bg-card border border-border rounded-2xl p-5 ${["done", "cancelled"].includes(b.status) ? "opacity-55" : ""}`}>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="font-medium">{b.name}</span>
                <span className="text-xs text-primary">{b.ref}</span>
                <span className="flex-1" />
                <select value={b.status} onChange={(e) => setStatus(b.id, e.target.value)} className="h-8 rounded-md border border-input bg-transparent px-2 text-sm">
                  {STATUS.map((s) => <option key={s} value={s} className="bg-background capitalize">{s}</option>)}
                </select>
                <a className="text-primary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${digits.startsWith("0") ? "61" + digits.slice(1) : digits}?text=${text}`} aria-label="WhatsApp"><MessageCircle className="w-4 h-4" /></a>
                <Button size="sm" variant="ghost" className="text-destructive cursor-pointer" onClick={() => del(b.id)} aria-label="Delete"><Trash2 className="w-4 h-4" /></Button>
              </div>
              <p className="text-sm">{b.service_label} · {b.package_label} · {b.time_window}</p>
              <p className="text-xs text-muted-foreground mt-1">{b.phone}{b.email ? ` · ${b.email}` : ""}{b.suburb ? ` · ${b.suburb}` : ""}{b.tank_size ? ` · ${b.tank_size}` : ""}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">{b.visit_dates.map((d) => <span key={d} className="rounded-full border border-primary/40 px-2.5 py-0.5 text-xs text-primary">{fmt(d)}</span>)}</div>
              {b.notes && <p className="text-sm text-muted-foreground mt-3 whitespace-pre-wrap">{b.notes}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
