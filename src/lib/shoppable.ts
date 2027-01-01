import { sql } from "./db";

/** One clickable area on a photo. x/y/w/h are percentages (0-100) of the photo. */
export interface Hotspot {
  id: string;
  label: string;
  note?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  productId?: string | null;
}

export interface ShoppablePhoto {
  id: number;
  title: string;
  image_url: string;
  hotspots: Hotspot[];
  active: boolean;
  sort_order: number;
}

let ready: Promise<void> | null = null;

/** Creates the table the first time it is needed (safe to call every request). */
export function ensureShoppableTable(): Promise<void> {
  if (!sql) return Promise.resolve();
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS shoppable_photos (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        image_url TEXT NOT NULL,
        hotspots JSONB NOT NULL DEFAULT '[]'::jsonb,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

const clamp = (n: unknown, lo: number, hi: number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
};

/** Accepts whatever the admin page sends and keeps only safe, well-formed hotspots. */
export function cleanHotspots(input: unknown): Hotspot[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 60).flatMap((raw): Hotspot[] => {
    if (!raw || typeof raw !== "object") return [];
    const r = raw as Record<string, unknown>;
    const w = clamp(r.w, 0.5, 100);
    const h = clamp(r.h, 0.5, 100);
    return [
      {
        id: String(r.id || Math.random().toString(36).slice(2)).slice(0, 40),
        label: String(r.label || "").trim().slice(0, 80) || "Plant",
        note: String(r.note || "").trim().slice(0, 200) || undefined,
        x: clamp(r.x, 0, 100 - w),
        y: clamp(r.y, 0, 100 - h),
        w,
        h,
        productId: r.productId ? String(r.productId).slice(0, 80) : null,
      },
    ];
  });
}
