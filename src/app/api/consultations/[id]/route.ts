import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { ensureServiceTables } from "@/lib/serviceRequests";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureServiceTables();
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const status = b.status === "done" ? "done" : "new";
  await sql`UPDATE consultations SET status = ${status} WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(_r: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  await ensureServiceTables();
  const { id } = await params;
  await sql`DELETE FROM consultations WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}
