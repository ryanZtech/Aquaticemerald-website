import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { cleanHotspots, ensureShoppableTable } from "@/lib/shoppable";

export const dynamic = "force-dynamic";

/**
 * Public: active photos with their clickable areas, each area already joined to
 * its linked product (name, link, lowest price, whether anything is in stock).
 * Admin (?all=1): every photo, with the raw product ids for editing.
 */
export async function GET(request: NextRequest) {
  if (!sql) return NextResponse.json([]);
  const all = request.nextUrl.searchParams.get("all") === "1";
  if (all) {
    const authError = await requireAdmin();
    if (authError) return authError;
  }

  try {
    await ensureShoppableTable();
    const photos = all
      ? await sql`SELECT id, title, image_url, hotspots, active, sort_order FROM shoppable_photos ORDER BY sort_order, id`
      : await sql`SELECT id, title, image_url, hotspots, active, sort_order FROM shoppable_photos WHERE active = TRUE ORDER BY sort_order, id`;
    if (all) return NextResponse.json(photos);

    const ids = Array.from(
      new Set(
        photos.flatMap((p) => (Array.isArray(p.hotspots) ? p.hotspots : []).map((h: { productId?: string }) => h.productId).filter(Boolean)),
      ),
    ) as string[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const products: any[] = ids.length
      ? await sql`
          SELECT p.id, p.slug, p.name,
            (SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.id AND v.active = TRUE) AS price,
            (SELECT COUNT(*) FROM product_variants v WHERE v.product_id = p.id AND v.active = TRUE AND v.stock_level <> 'none') AS in_stock,
            (SELECT i.image_url FROM images i WHERE i.product_id = p.id AND i.is_primary = TRUE LIMIT 1) AS img
          FROM products p WHERE p.id = ANY(${ids}) AND p.active = TRUE`
      : [];
    const byId = new Map(products.map((p) => [p.id, p]));
    return NextResponse.json(
      photos.map((p) => ({
        ...p,
        hotspots: (Array.isArray(p.hotspots) ? p.hotspots : []).map((h: { productId?: string }) => {
          const prod = h.productId ? byId.get(h.productId) : null;
          return {
            ...h,
            product: prod
              ? { slug: prod.slug, name: prod.name, price: prod.price == null ? null : Number(prod.price), inStock: Number(prod.in_stock) > 0, img: prod.img }
              : null,
          };
        }),
      })),
    );
  } catch (error) {
    console.error("Error fetching shoppable photos:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  try {
    await ensureShoppableTable();
    const b = await request.json();
    const title = String(b.title || "").trim();
    const image = String(b.image_url || "").trim();
    if (!title || !image) return NextResponse.json({ error: "Title and photo are required" }, { status: 400 });
    const rows = await sql`
      INSERT INTO shoppable_photos (title, image_url, hotspots, active)
      VALUES (${title}, ${image}, ${JSON.stringify(cleanHotspots(b.hotspots))}::jsonb, ${b.active !== false})
      RETURNING id, title, image_url, hotspots, active, sort_order`;
    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("Error creating shoppable photo:", error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}
