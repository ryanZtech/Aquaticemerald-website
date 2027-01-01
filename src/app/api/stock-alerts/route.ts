import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { ensureStockAlertsTable } from "@/lib/stockAlerts";

export const dynamic = "force-dynamic";

// Public: "tell me when this is back". Accepts an email address or a phone number.
export async function POST(request: NextRequest) {
  const limit = rateLimit(`stock-alert:${getClientIp(request.headers)}`, 8, 10 * 60 * 1000);
  if (!limit.success) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  try {
    const b = await request.json();
    const contact = String(b.contact || "").trim().slice(0, 120);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const isPhone = contact.replace(/\D/g, "").length >= 8 && /^[+\d\s()-]+$/.test(contact);
    if (!isEmail && !isPhone) {
      return NextResponse.json({ error: "Please enter a valid email or mobile number." }, { status: 400 });
    }
    const name = String(b.productName || "").trim().slice(0, 160);
    if (!name) return NextResponse.json({ error: "Missing product" }, { status: 400 });
    await ensureStockAlertsTable();
    await sql`INSERT INTO stock_alerts (product_id, product_name, variant_label, contact)
      VALUES (${b.productId ? String(b.productId).slice(0, 80) : null}, ${name}, ${b.variantLabel ? String(b.variantLabel).slice(0, 120) : null}, ${contact})`;
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Error saving stock alert:", error);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
}

export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json([]);
  try {
    await ensureStockAlertsTable();
    const rows = await sql`SELECT id, product_id, product_name, variant_label, contact, handled, created_at FROM stock_alerts ORDER BY handled, created_at DESC LIMIT 500`;
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Error loading stock alerts:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
