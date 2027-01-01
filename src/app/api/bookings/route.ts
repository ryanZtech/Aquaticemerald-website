import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { ensureServiceTables, emailSeller, makeRef } from "@/lib/serviceRequests";
import { BOOKING_PACKAGES, BOOKING_SERVICES, BOOKING_WINDOWS, visitDates } from "@/lib/bookingOptions";

export const dynamic = "force-dynamic";

// Public: blocked days come from GET /api/bookings/blocked. Admin: list all bookings.
export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json([]);
  await ensureServiceTables();
  const rows = await sql`SELECT id, ref, name, phone, email, suburb, tank_size, service_label, package_label,
    to_char(start_date, 'YYYY-MM-DD') AS start_date, time_window,
    (SELECT COALESCE(json_agg(to_char(d, 'YYYY-MM-DD') ORDER BY d), '[]'::json) FROM unnest(visit_dates) AS d) AS visit_dates,
    notes, status, created_at FROM bookings ORDER BY (status IN ('done','cancelled')), start_date, created_at DESC LIMIT 400`;
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(`booking:${getClientIp(request.headers)}`, 5, 10 * 60 * 1000);
  if (!limit.success) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  try {
    const b = await request.json();
    if (b.website) return NextResponse.json({ ok: true, ref: "BK-OK" }); // honeypot
    const name = String(b.name || "").trim().slice(0, 100);
    const phone = String(b.phone || "").trim().slice(0, 40);
    const email = String(b.email || "").trim().slice(0, 200);
    const service = BOOKING_SERVICES.find((s) => s.id === b.serviceId);
    const pack = BOOKING_PACKAGES.find((p) => p.id === b.packageId);
    const win = BOOKING_WINDOWS.find((w) => w.id === b.timeWindow);
    const start = String(b.startDate || "");
    if (name.length < 2) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    if (phone.replace(/\D/g, "").length < 8 || !/^[+\d\s()-]+$/.test(phone)) return NextResponse.json({ error: "Please enter a valid mobile number." }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "That email address does not look right." }, { status: 400 });
    if (!service || !pack || !win) return NextResponse.json({ error: "Please choose a service, package and time." }, { status: 400 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return NextResponse.json({ error: "Please choose a start date." }, { status: 400 });

    const today = new Date();
    const min = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1)).toISOString().slice(0, 10);
    const max = new Date(Date.UTC(today.getUTCFullYear() + 1, today.getUTCMonth(), today.getUTCDate())).toISOString().slice(0, 10);
    if (start < min || start > max) return NextResponse.json({ error: "Please choose a start date from tomorrow, within the next year." }, { status: 400 });

    await ensureServiceTables();
    const dates = visitDates(start, pack.intervalDays, pack.visits);
    const blocked = await sql`SELECT to_char(day, 'YYYY-MM-DD') AS day FROM booking_blocked_days WHERE day = ANY(${dates}::date[])`;
    if (blocked.some((r) => r.day === start)) return NextResponse.json({ error: "Sorry, that start day is not available. Please pick another." }, { status: 400 });
    const clash = blocked.map((r) => r.day);

    const ref = makeRef("BK");
    const notes = [String(b.notes || "").trim().slice(0, 1500), clash.length ? `Note: later visit date(s) fall on blocked days: ${clash.join(", ")}` : ""].filter(Boolean).join("\n");
    await sql`INSERT INTO bookings (ref, name, phone, email, suburb, tank_size, service_label, package_label, start_date, time_window, visit_dates, notes)
      VALUES (${ref}, ${name}, ${phone}, ${email || null}, ${String(b.suburb || "").trim().slice(0, 80) || null}, ${String(b.tankSize || "").trim().slice(0, 80) || null},
        ${service.label}, ${pack.label}, ${start}, ${win.label}, ${dates}::date[], ${notes || null})`;
    await emailSeller(`New booking request ${ref}`, [
      ["Name", name], ["Phone", phone], ["Email", email || "-"], ["Suburb", String(b.suburb || "-")], ["Tank size", String(b.tankSize || "-")],
      ["Service", service.label], ["Package", pack.label], ["Time", win.label], ["Visits", dates.join(", ")], ["Notes", notes || "-"],
    ], email || undefined);
    return NextResponse.json({ ok: true, ref, dates, service: service.label, package: pack.label, window: win.label }, { status: 201 });
  } catch (e) {
    console.error("Booking failed:", e);
    return NextResponse.json({ error: "Could not send your booking. Please try again or message us on WhatsApp." }, { status: 500 });
  }
}
