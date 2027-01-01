import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { ensureServiceTables } from "@/lib/serviceRequests";

export const dynamic = "force-dynamic";

// Public: days customers cannot book (used to grey them out).
export async function GET() {
  if (!sql) return NextResponse.json([]);
  try {
    await ensureServiceTables();
    return NextResponse.json(await sql`SELECT to_char(day, 'YYYY-MM-DD') AS day, reason FROM booking_blocked_days WHERE day >= CURRENT_DATE ORDER BY day`);
  } catch {
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureServiceTables();
  const b = await request.json().catch(() => ({}));
  const day = String(b.day || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NextResponse.json({ error: "Bad date" }, { status: 400 });
  await sql`INSERT INTO booking_blocked_days (day, reason) VALUES (${day}::date, ${String(b.reason || "").slice(0, 100) || null}) ON CONFLICT (day) DO NOTHING`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureServiceTables();
  const day = request.nextUrl.searchParams.get("day") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NextResponse.json({ error: "Bad date" }, { status: 400 });
  await sql`DELETE FROM booking_blocked_days WHERE day = ${day}::date`;
  return NextResponse.json({ ok: true });
}
