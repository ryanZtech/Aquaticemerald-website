import { sql } from "./db";

let ready: Promise<void> | null = null;

/** Creates the consultation / booking tables the first time they are needed. */
export function ensureServiceTables(): Promise<void> {
  if (!sql) return Promise.resolve();
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS consultations (
        id SERIAL PRIMARY KEY, ref TEXT NOT NULL, name TEXT NOT NULL, contact TEXT NOT NULL,
        message TEXT NOT NULL, image_urls TEXT[] NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'new', created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP)`;
      await sql`CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY, ref TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT,
        suburb TEXT, tank_size TEXT, service_label TEXT NOT NULL, package_label TEXT NOT NULL,
        start_date DATE NOT NULL, time_window TEXT NOT NULL, visit_dates DATE[] NOT NULL DEFAULT '{}',
        notes TEXT, status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP)`;
      await sql`CREATE TABLE IF NOT EXISTS booking_blocked_days (day DATE PRIMARY KEY, reason TEXT)`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

export function makeRef(prefix: string): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${s}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Best-effort email to the seller. Never throws: the request is already saved. */
export async function emailSeller(subject: string, lines: [string, string][], replyTo?: string) {
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key || !sql) return;
    const rows = await sql`SELECT value FROM store_settings WHERE key = 'seller_email' LIMIT 1`;
    const to = rows[0]?.value || process.env.SELLER_EMAIL;
    if (!to) return;
    const html = `<div style="font-family:sans-serif;max-width:560px;margin:0 auto"><h2>${esc(subject)}</h2>${lines
      .map(([k, v]) => `<p style="margin:6px 0"><strong>${esc(k)}:</strong> ${esc(v).replace(/\n/g, "<br>")}</p>`)
      .join("")}</div>`;
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Aquatic Emerald <orders@aquaticemerald.com>",
        to,
        ...(replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? { reply_to: replyTo } : {}),
        subject,
        html,
      }),
    });
  } catch (e) {
    console.error("emailSeller failed:", e);
  }
}
