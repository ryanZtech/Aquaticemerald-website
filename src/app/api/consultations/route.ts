import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { ensureServiceTables, emailSeller, makeRef } from "@/lib/serviceRequests";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`consult:${getClientIp(request.headers)}`, 5, 10 * 60 * 1000);
  if (!limit.success) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  try {
    const b = await request.json();
    if (b.website) return NextResponse.json({ ok: true, ref: "AE-OK" }); // honeypot
    const name = String(b.name || "").trim().slice(0, 100);
    const contact = String(b.contact || "").trim().slice(0, 120);
    const message = String(b.message || "").trim().slice(0, 3000);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const isPhone = contact.replace(/\D/g, "").length >= 8 && /^[+\d\s()-]+$/.test(contact);
    if (name.length < 2) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    if (!isEmail && !isPhone) return NextResponse.json({ error: "Please enter a valid email or mobile number." }, { status: 400 });
    if (message.length < 10) return NextResponse.json({ error: "Tell us a little about your tank or idea (at least 10 characters)." }, { status: 400 });
    const images = (Array.isArray(b.images) ? b.images : [])
      .map(String)
      .filter((u: string) => /^https:\/\//.test(u))
      .slice(0, 4);
    await ensureServiceTables();
    const ref = makeRef("CON");
    await sql`INSERT INTO consultations (ref, name, contact, message, image_urls) VALUES (${ref}, ${name}, ${contact}, ${message}, ${images})`;
    await emailSeller(`New consultation request ${ref}`, [["Name", name], ["Contact", contact], ["Message", message], ["Photos", images.join("\n") || "none"]], isEmail ? contact : undefined);
    return NextResponse.json({ ok: true, ref }, { status: 201 });
  } catch (e) {
    console.error("Consultation failed:", e);
    return NextResponse.json({ error: "Could not send. Please try again or message us on WhatsApp." }, { status: 500 });
  }
}

export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json([]);
  await ensureServiceTables();
  return NextResponse.json(await sql`SELECT id, ref, name, contact, message, image_urls, status, created_at FROM consultations ORDER BY (status = 'done'), created_at DESC LIMIT 300`);
}
