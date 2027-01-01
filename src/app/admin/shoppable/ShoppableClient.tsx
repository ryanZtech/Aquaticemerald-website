"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import { Plus, Trash2, Upload, MousePointerClick } from "lucide-react";
import { toast } from "sonner";
import { uploadImageFile } from "@/lib/clientImageUpload";
import type { Hotspot } from "@/lib/shoppable";

interface Photo {
  id?: number;
  title: string;
  image_url: string;
  hotspots: Hotspot[];
  active: boolean;
}
interface ProductOption { id: string; name: string }

const newId = () => Math.random().toString(36).slice(2, 10);

export default function ShoppableClient() {
  const [photos, setPhotos] = useState<(Photo & { id: number })[]>([]);
  const [draft, setDraft] = useState<Photo | null>(null);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x0: number; y0: number; id: string } | null>(null);

  const load = async () => {
    const res = await fetch("/api/shoppable?all=1");
    if (res.ok) setPhotos(await res.json());
  };
  useEffect(() => {
    load();
    fetch("/api/products")
      .then((r) => r.json())
      .then((rows) => Array.isArray(rows) && setProducts(rows.map((p: ProductOption) => ({ id: p.id, name: p.name }))))
      .catch(() => {});
  }, []);

  const pct = (e: React.PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    return {
      x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    };
  };
  const patch = (id: string, change: Partial<Hotspot>) =>
    setDraft((d) => d && { ...d, hotspots: d.hotspots.map((h) => (h.id === id ? { ...h, ...change } : h)) });

  const onDown = (e: React.PointerEvent) => {
    if (!draft) return;
    const { x, y } = pct(e);
    const id = newId();
    drag.current = { x0: x, y0: y, id };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setDraft({ ...draft, hotspots: [...draft.hotspots, { id, label: "", x, y, w: 0.5, h: 0.5, productId: null }] });
    setSelected(id);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const { x, y } = pct(e);
    patch(d.id, { x: Math.min(x, d.x0), y: Math.min(y, d.y0), w: Math.max(0.5, Math.abs(x - d.x0)), h: Math.max(0.5, Math.abs(y - d.y0)) });
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    // A click without dragging makes a small default area around the click.
    if (d && draft) {
      const h = draft.hotspots.find((s) => s.id === d.id);
      if (h && h.w <= 1 && h.h <= 1) patch(d.id, { x: Math.max(0, d.x0 - 3), y: Math.max(0, d.y0 - 3), w: 6, h: 6 });
    }
  };

  const onFile = async (file?: File) => {
    if (!file || !draft) return;
    setUploading(true);
    const res = await uploadImageFile(file, "/api/gallery/upload");
    setUploading(false);
    if (res.url) setDraft({ ...draft, image_url: res.url });
    else toast.error(res.error || "Upload failed");
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.image_url) return toast.error("Add a title and a photo first");
    setSaving(true);
    const res = await fetch(draft.id ? `/api/shoppable/${draft.id}` : "/api/shoppable", {
      method: draft.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Saved");
      setDraft(null);
      setSelected(null);
      load();
    } else toast.error((await res.json().catch(() => ({}))).error || "Could not save");
  };
  const remove = async (id: number) => {
    if (!confirm("Delete this photo and all its clickable areas?")) return;
    const res = await fetch(`/api/shoppable/${id}`, { method: "DELETE" });
    if (res.ok) load();
    else toast.error("Could not delete");
  };

  if (!draft) {
    return (
      <div>
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-serif text-3xl font-light">Shoppable photos</h1>
          <Button onClick={() => setDraft({ title: "", image_url: "", hotspots: [], active: true })} className="gap-2 cursor-pointer">
            <Plus className="w-4 h-4" /> New photo
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mb-8 max-w-2xl">
          Upload a tank photo, drag boxes over the plants, name them and (optionally) link each one to a product.
          Visitors tap a plant on the home page and see its name, price and a buy button.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((p) => (
            <div key={p.id} className="bg-card border border-border rounded-2xl overflow-hidden">
              <img src={p.image_url} alt={p.title} className="w-full h-44 object-cover" />
              <div className="p-4">
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-muted-foreground mb-3">
                  {p.hotspots.length} clickable area{p.hotspots.length === 1 ? "" : "s"} · {p.active ? "Showing on site" : "Hidden"}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => setDraft(p)}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-destructive cursor-pointer" onClick={() => remove(p.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </div>
          ))}
          {photos.length === 0 && <p className="text-muted-foreground text-sm">No photos yet. Press “New photo”.</p>}
        </div>
      </div>
    );
  }

  const sel = draft.hotspots.find((h) => h.id === selected) || null;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-serif text-3xl font-light">{draft.id ? "Edit" : "New"} shoppable photo</h1>
        <div className="flex gap-2">
          <Button variant="outline" className="cursor-pointer" onClick={() => { setDraft(null); setSelected(null); }}>Cancel</Button>
          <Button onClick={save} disabled={saving} className="cursor-pointer">{saving ? "Saving…" : "Save"}</Button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2">
              <Label htmlFor="st">Title</Label>
              <Input id="st" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Red Rotala Nature Tank" />
            </div>
            <div className="space-y-2">
              <Label>Photo</Label>
              <label className="flex items-center gap-2 h-9 px-3 rounded-md border border-input text-sm cursor-pointer hover:bg-accent">
                <Upload className="w-4 h-4" /> {uploading ? "Uploading…" : draft.image_url ? "Replace photo" : "Choose photo"}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
            </div>
          </div>
          {draft.image_url ? (
            <>
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                <MousePointerClick className="w-3.5 h-3.5" /> Click and drag on the photo to draw an area around a plant.
              </p>
              <div
                ref={boxRef}
                className="relative select-none touch-none cursor-crosshair overflow-hidden rounded-xl border border-border"
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
              >
                <img src={draft.image_url} alt="" draggable={false} className="block w-full" />
                {draft.hotspots.map((h, i) => (
                  <div
                    key={h.id}
                    onPointerDown={(e) => { e.stopPropagation(); setSelected(h.id); }}
                    className={`absolute rounded-md border-2 ${h.id === selected ? "border-primary bg-primary/25" : "border-white/80 bg-white/10"}`}
                    style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.w}%`, height: `${h.h}%` }}
                  >
                    <span className="absolute -top-2 -left-2 h-5 min-w-5 px-1 rounded-full bg-black text-white text-[10px] flex items-center justify-center">{i + 1}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">Choose a photo to start drawing areas.</div>
          )}
        </div>

        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Show on the website
          </label>
          <div className="space-y-2">
            {draft.hotspots.map((h, i) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setSelected(h.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm cursor-pointer ${h.id === selected ? "border-primary bg-primary/10" : "border-border"}`}
              >
                <span className="font-medium">{i + 1}. {h.label || "Unnamed area"}</span>
                {h.productId && <span className="block text-xs text-primary">Linked to a product</span>}
              </button>
            ))}
          </div>
          {sel && (
            <div className="rounded-xl border border-border p-4 space-y-3 bg-card">
              <div className="space-y-2">
                <Label htmlFor="hl">Name shown to visitors</Label>
                <Input id="hl" value={sel.label} onChange={(e) => patch(sel.id, { label: e.target.value })} placeholder="e.g. Rotala Blood Red" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hp">Link to a product (optional)</Label>
                <select
                  id="hp"
                  value={sel.productId || ""}
                  onChange={(e) => {
                    const p = products.find((x) => x.id === e.target.value);
                    patch(sel.id, { productId: e.target.value || null, ...(p && !sel.label ? { label: p.name } : {}) });
                  }}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-2 text-sm"
                >
                  <option value="">Not for sale (just a name)</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="hn">Small note (optional)</Label>
                <Input id="hn" value={sel.note || ""} onChange={(e) => patch(sel.id, { note: e.target.value })} placeholder="e.g. Grows fast, trim weekly" />
              </div>
              <Button variant="ghost" size="sm" className="text-destructive cursor-pointer gap-1" onClick={() => { setDraft({ ...draft, hotspots: draft.hotspots.filter((h) => h.id !== sel.id) }); setSelected(null); }}>
                <Trash2 className="w-4 h-4" /> Remove this area
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
