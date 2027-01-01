import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { cleanHotspots, ensureShoppableTable } from "@/lib/shoppable";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  try {
    await ensureShoppableTable();
    const { id } = await params;
    const b = await request.json();
    const title = String(b.title || "").trim();
    const image = String(b.image_url || "").trim();
    if (!title || !image) return NextResponse.json({ error: "Title and photo are required" }, { status: 400 });
    const rows = await sql`
      UPDATE shoppable_photos
      SET title = ${title}, image_url = ${image},
          hotspots = ${JSON.stringify(cleanHotspots(b.hotspots))}::jsonb,
          active = ${b.active !== false}
      WHERE id = ${Number(id)}
      RETURNING id, title, image_url, hotspots, active, sort_order`;
    if (!rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("Error updating shoppable photo:", error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  try {
    await ensureShoppableTable();
    const { id } = await params;
    await sql`DELETE FROM shoppable_photos WHERE id = ${Number(id)}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting shoppable photo:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
