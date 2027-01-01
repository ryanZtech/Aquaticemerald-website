"use client";

import { useEffect, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { Check, Trash2, MessageCircle, Mail } from "lucide-react";
import { toast } from "sonner";

interface Row { id: number; ref: string; name: string; contact: string; message: string; image_urls: string[]; status: string; created_at: string }

export default function ConsultationsClient() {
  const [rows, setRows] = useState<Row[]>([]);
  const load = async () => { const r = await fetch("/api/consultations"); if (r.ok) setRows(await r.json()); };
  useEffect(() => { load(); }, []);
  const mark = async (id: number, status: string) => { await fetch(`/api/consultations/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); load(); };
  const del = async (id: number) => { if (!confirm("Delete this request?")) return; const r = await fetch(`/api/consultations/${id}`, { method: "DELETE" }); if (r.ok) load(); else toast.error("Could not delete"); };

  return (
    <div>
      <h1 className="font-serif text-3xl font-light mb-2">Consultation requests</h1>
      <p className="text-sm text-muted-foreground mb-8 max-w-2xl">Messages and tank photos sent from the Consultation page. Reply on WhatsApp or email, then tick it off.</p>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No requests yet.</p>}
      <div className="space-y-4">
        {rows.map((r) => {
          const isEmail = r.contact.includes("@");
          const digits = r.contact.replace(/\D/g, "");
          const msg = encodeURIComponent(`Hi ${r.name}, thanks for your consultation request (${r.ref}) with Aquatic Emerald.`);
          return (
            <div key={r.id} className={`bg-card border border-border rounded-2xl p-5 ${r.status === "done" ? "opacity-50" : ""}`}>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="font-medium">{r.name}</span>
                <span className="text-xs text-primary">{r.ref}</span>
                <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("en-AU")}</span>
                <span className="flex-1" />
                {isEmail ? (
                  <a className="text-primary" href={`mailto:${r.contact}?subject=${encodeURIComponent("Your Aquatic Emerald consultation")}&body=${msg}`} aria-label="Email"><Mail className="w-4 h-4" /></a>
                ) : (
                  <a className="text-primary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${digits.startsWith("0") ? "61" + digits.slice(1) : digits}?text=${msg}`} aria-label="WhatsApp"><MessageCircle className="w-4 h-4" /></a>
                )}
                <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => mark(r.id, r.status === "done" ? "new" : "done")} aria-label="Toggle done"><Check className="w-4 h-4" /></Button>
                <Button size="sm" variant="ghost" className="text-destructive cursor-pointer" onClick={() => del(r.id)} aria-label="Delete"><Trash2 className="w-4 h-4" /></Button>
              </div>
              <p className="text-xs text-muted-foreground mb-2">{r.contact}</p>
              <p className="text-sm whitespace-pre-wrap">{r.message}</p>
              {r.image_urls?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {r.image_urls.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" className="h-24 w-24 object-cover rounded-lg border border-border" /></a>)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
