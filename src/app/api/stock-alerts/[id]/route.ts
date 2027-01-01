import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { ensureStockAlertsTable } from "@/lib/stockAlerts";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureStockAlertsTable();
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  await sql`UPDATE stock_alerts SET handled = ${b.handled !== false} WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureStockAlertsTable();
  const { id } = await params;
  await sql`DELETE FROM stock_alerts WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}
