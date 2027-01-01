import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { ensureServiceTables } from "@/lib/serviceRequests";

const STATUSES = ["pending", "confirmed", "done", "cancelled"];

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureServiceTables();
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  if (!STATUSES.includes(b.status)) return NextResponse.json({ error: "Bad status" }, { status: 400 });
  await sql`UPDATE bookings SET status = ${b.status} WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(_r: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureServiceTables();
  const { id } = await params;
  await sql`DELETE FROM bookings WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}
