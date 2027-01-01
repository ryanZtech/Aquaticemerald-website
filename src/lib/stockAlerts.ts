import { sql } from "./db";

let ready: Promise<void> | null = null;

/** Creates the restock-alerts table the first time it is needed. */
export function ensureStockAlertsTable(): Promise<void> {
  if (!sql) return Promise.resolve();
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS stock_alerts (
        id SERIAL PRIMARY KEY,
        product_id TEXT,
        product_name TEXT NOT NULL,
        variant_label TEXT,
        contact TEXT NOT NULL,
        handled BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}
