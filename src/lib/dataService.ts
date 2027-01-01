import { sql } from "./db";
import {
  Product,
  PickupLocation,
  PickupHour,
  ValuePackItem,
} from "./staticData";

export interface Faq {
  id: number;
  title: string;
  slug: string;
  body: string;
  display_order: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Guide {
  id: number;
  title: string;
  slug: string;
  body: string;
  display_order: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

function mapDbProduct(row: any): Product {
  let dbVariants = [];
  if (Array.isArray(row.variants)) {
    dbVariants = row.variants;
  } else if (typeof row.variants === "string") {
    try {
      dbVariants = JSON.parse(row.variants);
    } catch {
      dbVariants = [];
    }
  }

  let dbImages = [];
  if (Array.isArray(row.images)) {
    dbImages = row.images;
  } else if (typeof row.images === "string") {
    try {
      dbImages = JSON.parse(row.images);
    } catch {
      dbImages = [];
    }
  }

  let dbPackItems: ValuePackItem[] = [];
  if (Array.isArray(row.pack_items)) {
    dbPackItems = row.pack_items;
  } else if (typeof row.pack_items === "string") {
    try {
      dbPackItems = JSON.parse(row.pack_items);
    } catch {
      dbPackItems = [];
    }
  }

  let dbVariantOptions: string[] = [];
  if (Array.isArray(row.variant_options)) {
    dbVariantOptions = row.variant_options.filter((value: unknown): value is string => typeof value === "string");
  } else if (row.variant_options) {
    try {
      const parsed = typeof row.variant_options === "string" ? JSON.parse(row.variant_options) : row.variant_options;
      if (Array.isArray(parsed)) {
        dbVariantOptions = parsed.filter((value: unknown): value is string => typeof value === "string");
      }
    } catch {
      dbVariantOptions = [];
    }
  }

  return {
    id: String(row.id),
    slug: String(row.slug || row.id),
    name: String(row.name || "Unnamed product"),
    category: row.category || "plants",
    description: row.description || "",
    careLevel: row.care_level || "",
    light: row.light || "",
    avgSize: row.avg_size || "",
    origin: row.origin || "",
    co2: row.co2 || "",
    img: row.img || "",
    images: dbImages,
    variantOptions: dbVariantOptions,
    valuePack: row.value_pack === true || row.value_pack === "t",
    valuePackSyncStock: row.value_pack_sync_stock === true || row.value_pack_sync_stock === "t",
    packItems: dbPackItems,
    variants: dbVariants.map((v: any) => ({
      id: v.id,
      label: v.label,
      price:
        typeof v.price === "string"
          ? parseFloat(v.price)
          : Number(v.price || 0),
      stock_level: v.stock_level,
      image_url: v.image_url,
    })),
  };
}

export async function getProducts(category?: string): Promise<Product[]> {
  if (!sql) {
    console.error("Neon Database: DATABASE_URL is missing. No data available.");
    return [];
  }

  try {
    const rows = await sql`
      SELECT
        p.id, p.slug, p.name, c.slug as category, p.full_description as description,
        p.value_pack, p.value_pack_sync_stock,
        i.image_url as img,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Care Level' LIMIT 1) as care_level,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Light' LIMIT 1) as light,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Average Size' LIMIT 1) as avg_size,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Origin' LIMIT 1) as origin,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'CO2' LIMIT 1) as co2,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Variant Options' LIMIT 1) as variant_options,
        coalesce((
          SELECT json_agg(
            json_build_object(
              'id', v.id,
              'label', v.label,
              'price', v.price,
              'stock_level', v.stock_level,
              'image_url', (
                SELECT vi.image_url
                FROM variant_images vi
                WHERE vi.variant_id = v.id AND vi.is_primary = TRUE
                LIMIT 1
              )
            )
            ORDER BY v.sort_order, v.label, v.id
          )
          FROM product_variants v
          WHERE v.product_id = p.id AND v.active = TRUE
        ), '[]'::json) as variants,
        coalesce((
          SELECT json_agg(
            json_build_object(
              'variant_id', vpi.item_variant_id,
              'quantity', vpi.quantity,
              'product_name', ip.name,
              'product_slug', ip.slug,
              'variant_label', iv.label,
              'stock_level', iv.stock_level
            )
            ORDER BY vpi.sort_order, vpi.id
          )
          FROM value_pack_items vpi
          JOIN product_variants iv ON iv.id = vpi.item_variant_id
          JOIN products ip ON ip.id = iv.product_id
          WHERE vpi.pack_product_id = p.id
        ), '[]'::json) as pack_items,
        coalesce((
          SELECT json_agg(
            json_build_object(
              'id', img.id,
              'image_url', img.image_url,
              'alt_text', img.alt_text,
              'is_primary', img.is_primary
            )
            ORDER BY img.is_primary DESC, img.id ASC
          )
          FROM images img
          WHERE img.product_id = p.id
        ), '[]'::json) as images
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN images i ON p.id = i.product_id AND i.is_primary = TRUE
      WHERE p.active = TRUE
        AND (c.id IS NULL OR c.active = TRUE)
        AND (${!category || category === "all" ? true : false} OR c.slug = ${category})
      GROUP BY p.id, p.slug, p.name, c.slug, p.full_description, p.value_pack, p.value_pack_sync_stock, i.image_url
    `;

    const allProducts = rows.map(mapDbProduct);
    return allProducts;
  } catch (error) {
    console.error("Neon Database query failed for products:", error);
    return [];
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!sql) {
    throw new Error("Database not configured");
  }

  try {
    const rows = await sql`
      SELECT
        p.id, p.slug, p.name, c.slug as category, p.full_description as description,
        p.value_pack, p.value_pack_sync_stock,
        i.image_url as img,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Care Level' LIMIT 1) as care_level,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Light' LIMIT 1) as light,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Average Size' LIMIT 1) as avg_size,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Origin' LIMIT 1) as origin,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'CO2' LIMIT 1) as co2,
        (SELECT value FROM product_attribute_values pav JOIN product_attributes pa ON pav.attribute_id = pa.id WHERE pav.product_id = p.id AND pa.name = 'Variant Options' LIMIT 1) as variant_options,
        coalesce((
          SELECT json_agg(
            json_build_object(
              'id', v.id,
              'label', v.label,
              'price', v.price,
              'stock_level', v.stock_level,
              'image_url', (
                SELECT vi.image_url
                FROM variant_images vi
                WHERE vi.variant_id = v.id AND vi.is_primary = TRUE
                LIMIT 1
              )
            )
            ORDER BY v.sort_order, v.label, v.id
          )
          FROM product_variants v
          WHERE v.product_id = p.id AND v.active = TRUE
        ), '[]'::json) as variants,
        coalesce((
          SELECT json_agg(
            json_build_object(
              'variant_id', vpi.item_variant_id,
              'quantity', vpi.quantity,
              'product_name', ip.name,
              'product_slug', ip.slug,
              'variant_label', iv.label,
              'stock_level', iv.stock_level
            )
            ORDER BY vpi.sort_order, vpi.id
          )
          FROM value_pack_items vpi
          JOIN product_variants iv ON iv.id = vpi.item_variant_id
          JOIN products ip ON ip.id = iv.product_id
          WHERE vpi.pack_product_id = p.id
        ), '[]'::json) as pack_items,
        coalesce((
          SELECT json_agg(
            json_build_object(
              'id', img.id,
              'image_url', img.image_url,
              'alt_text', img.alt_text,
              'is_primary', img.is_primary
            )
            ORDER BY img.is_primary DESC, img.id ASC
          )
          FROM images img
          WHERE img.product_id = p.id
        ), '[]'::json) as images
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN images i ON p.id = i.product_id AND i.is_primary = TRUE
      WHERE (p.slug = ${slug} OR p.id = ${slug})
        AND p.active = TRUE
        AND (c.id IS NULL OR c.active = TRUE)
      GROUP BY p.id, p.slug, p.name, c.slug, p.full_description, p.value_pack, p.value_pack_sync_stock, i.image_url
      LIMIT 1
    `;

    if (rows.length === 0) return null;
    return mapDbProduct(rows[0]);
  } catch (error) {
    console.error(
      `Neon Database query failed for product slug ${slug}:`,
      error,
    );
    throw error;
  }
}

export async function getLocations(): Promise<PickupLocation[]> {
  if (!sql) {
    console.error("Neon Database: DATABASE_URL is missing. No data available.");
    return [];
  }

  try {
    const rows = await sql`
      SELECT id, name, address as detail
      FROM pickup_locations
      WHERE active = TRUE
      ORDER BY id ASC
    `;

    return rows.map((r: any) => ({
      id: Number(r.id),
      name: r.name,
      detail: r.detail || "",
    }));
  } catch (error) {
    console.error("Neon Database query failed for pickup locations:", error);
    return [];
  }
}

export async function getHours(): Promise<PickupHour[]> {
  if (!sql) {
    console.error("Neon Database: DATABASE_URL is missing. No data available.");
    return [];
  }

  try {
    const rows = await sql`
      SELECT
        r.weekday,
        MIN(r.start_time)::text || ' – ' || MAX(r.end_time)::text as time_range
      FROM weekly_availability_rules r
      JOIN pickup_locations l
        ON l.id = r.pickup_location_id AND l.active = TRUE
      WHERE r.active = TRUE
      GROUP BY r.weekday
      ORDER BY r.weekday ASC
    `;

    const dayMap: Record<number, string> = {
      0: "Sunday",
      1: "Monday",
      2: "Tuesday",
      3: "Wednesday",
      4: "Thursday",
      5: "Friday",
      6: "Saturday",
    };

    return rows.map((r: any, idx: number) => ({
      id: idx + 1,
      dayRange: dayMap[r.weekday] || "Unknown",
      timeRange: r.time_range,
    }));
  } catch (error) {
    console.error("Neon Database query failed for pickup hours:", error);
    return [];
  }
}

export async function hasAvailablePromoCodes(): Promise<boolean> {
  if (!sql) return false;
  try {
    const rows = await sql`
      SELECT EXISTS (
        SELECT 1 FROM discount_codes dc
        WHERE dc.active = TRUE AND dc.valid_from <= CURRENT_TIMESTAMP
          AND (dc.valid_until IS NULL OR dc.valid_until >= CURRENT_TIMESTAMP)
          AND (dc.max_uses IS NULL OR (SELECT COUNT(*) FROM orders o WHERE o.promo_code = dc.code) < dc.max_uses)
      ) AS available
    `;
    return rows[0]?.available === true;
  } catch (error) {
    console.error("Failed to check promo availability:", error);
    return false;
  }
}

export async function getStoreSettings(): Promise<Record<string, string>> {
  if (!sql) return {};
  try {
    const rows = await sql`SELECT key, value FROM store_settings`;
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  } catch (error) {
    console.error("Neon Database query failed for store settings:", error);
    return {};
  }
}

export interface GalleryItem {
  id: number;
  title: string;
  description: string;
  /** Cover image — the first entry of `images`. */
  image_url: string;
  /** Every photo in the entry, in display order. */
  images: string[];
  created_at: string;
}

export async function getGalleryItems(): Promise<GalleryItem[]> {
  if (!sql) {
    console.error("Neon Database: DATABASE_URL is missing. No data available.");
    return [];
  }

  try {
    const rows = await sql`
      SELECT id, title, description, image_url, image_urls, created_at
      FROM gallery_items
      ORDER BY created_at DESC
    `;

    return rows.map((row: any) => {
      const urls = Array.isArray(row.image_urls)
        ? row.image_urls.map((url: unknown) => String(url || "").trim()).filter(Boolean)
        : [];
      // Rows saved before multi-image support only have the single cover.
      const images = urls.length > 0
        ? urls
        : [String(row.image_url || "")].filter(Boolean);

      return {
        id: Number(row.id),
        title: row.title,
        description: row.description || "",
        image_url: images[0] || String(row.image_url || ""),
        images,
        created_at: row.created_at,
      };
    });
  } catch (error) {
    console.error("Neon Database query failed for gallery:", error);
    return [];
  }
}

export async function getGuides(): Promise<Guide[]> {
  if (!sql) {
    console.error("Neon Database: DATABASE_URL is missing. No data available.");
    return [];
  }

  try {
    const rows = await sql`
      SELECT id, title, slug, body, display_order, active, created_at, updated_at
      FROM guides
      WHERE active = TRUE
      ORDER BY display_order ASC, created_at DESC
    `;

    return rows.map((row: any) => ({
      id: Number(row.id),
      title: row.title,
      slug: row.slug,
      body: row.body,
      display_order: Number(row.display_order),
      active: Boolean(row.active),
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));
  } catch (error) {
    console.error("Neon Database query failed for guides:", error);
    return [];
  }
}

export async function getFaqs(): Promise<Faq[]> {
  if (!sql) {
    console.error("Neon Database: DATABASE_URL is missing. No data available.");
    return [];
  }

  try {
    const rows = await sql`
      SELECT id, title, slug, body, display_order, active, created_at, updated_at
      FROM faqs
      WHERE active = TRUE
      ORDER BY display_order ASC, created_at DESC
    `;

    return rows.map((row: any) => ({
      id: Number(row.id),
      title: row.title,
      slug: row.slug,
      body: row.body,
      display_order: Number(row.display_order),
      active: Boolean(row.active),
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));
  } catch (error) {
    console.error("Neon Database query failed for FAQs:", error);
    return [];
  }
}

function normalizeWhatsApp(value: string | undefined | null): string {
  let val = String(value || "").replace(/\D/g, "");
  if (val.startsWith("0")) val = "61" + val.substring(1);
  return val;
}

export async function getSellerWhatsApp(): Promise<string> {
  // Match the order route's fallback: a deployment may configure the number
  // in SELLER_WHATSAPP without ever writing it to store_settings.
  if (!sql) {
    return normalizeWhatsApp(process.env.SELLER_WHATSAPP);
  }

  try {
    const rows = await sql`
      SELECT value
      FROM store_settings
      WHERE key = 'seller_whatsapp'
      LIMIT 1
    `;

    return normalizeWhatsApp(rows[0]?.value || process.env.SELLER_WHATSAPP);
  } catch (error) {
    console.error("Neon Database query failed for WhatsApp setting:", error);
    return normalizeWhatsApp(process.env.SELLER_WHATSAPP);
  }
}
