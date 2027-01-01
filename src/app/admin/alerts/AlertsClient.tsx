"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { Check, Trash2, MessageCircle, Mail } from "lucide-react";
import { toast } from "sonner";

interface Alert {
  id: number;
  product_name: string;
  variant_label: string | null;
  contact: string;
  handled: boolean;
  created_at: string;
}

export default function AlertsClient() {
  const [rows, setRows] = useState<Alert[]>([]);
  const [showDone, setShowDone] = useState(false);
  const load = async () => {
    const res = await fetch("/api/stock-alerts");
    if (res.ok) setRows(await res.json());
  };
  useEffect(() => { load(); }, []);

  const groups = useMemo(() => {
    const m = new Map<string, Alert[]>();
    rows.filter((r) => showDone || !r.handled).forEach((r) => {
      const k = r.product_name + (r.variant_label ? ` (${r.variant_label})` : "");
      m.set(k, [...(m.get(k) || []), r]);
    });
    return Array.from(m.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [rows, showDone]);

  const mark = async (id: number, handled: boolean) => {
    await fetch(`/api/stock-alerts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ handled }) });
    load();
  };
  const del = async (id: number) => {
    const res = await fetch(`/api/stock-alerts/${id}`, { method: "DELETE" });
    if (res.ok) load(); else toast.error("Could not delete");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-serif text-3xl font-light">Restock alerts</h1>
        <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show done</label>
      </div>
      <p className="text-sm text-muted-foreground mb-8 max-w-2xl">
        People who pressed “Notify me” on something that was out of stock. Most wanted is at the top, so it shows what to propagate next. Message them when it is back, then tick it off.
      </p>
      {groups.length === 0 && <p className="text-muted-foreground text-sm">Nothing waiting.</p>}
      <div className="space-y-5">
        {groups.map(([name, list]) => (
          <div key={name} className="bg-card border border-border rounded-2xl p-5">
            <p className="font-medium mb-3">{name} <span className="text-primary text-sm">· {list.length} waiting</span></p>
            <div className="divide-y divide-border">
              {list.map((a) => {
                const isEmail = a.contact.includes("@");
                const digits = a.contact.replace(/\D/g, "");
                const msg = encodeURIComponent(`Hi! Good news, ${name} is back in stock at Aquatic Emerald. Order here: https://aquaticemerald.com/products`);
                return (
                  <div key={a.id} className={`flex flex-wrap items-center gap-3 py-2.5 ${a.handled ? "opacity-50" : ""}`}>
                    <span className="flex-1 min-w-[10rem] text-sm">{a.contact}</span>
                    <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleDateString("en-AU")}</span>
                    {isEmail ? (
                      <a className="text-primary" href={`mailto:${a.contact}?subject=${encodeURIComponent(name + " is back in stock")}&body=${msg}`} aria-label="Email"><Mail className="w-4 h-4" /></a>
                    ) : (
                      <a className="text-primary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${digits.startsWith("0") ? "61" + digits.slice(1) : digits}?text=${msg}`} aria-label="WhatsApp"><MessageCircle className="w-4 h-4" /></a>
                    )}
                    <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => mark(a.id, !a.handled)} aria-label="Toggle done"><Check className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" className="text-destructive cursor-pointer" onClick={() => del(a.id)} aria-label="Delete"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
