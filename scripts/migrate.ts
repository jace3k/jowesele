import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { generateToken } from "@/lib/tokens";

/**
 * Applies committed SQL migrations, then makes sure the single `settings` row
 * exists. Runs in the one-off `migrate` compose service
 * (MIGRATIONS_DIR=/app/migrations) before the app and worker start, and
 * locally via `pnpm db:migrate`.
 */
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const migrationsFolder = path.resolve(
  process.env.MIGRATIONS_DIR ?? "src/db/migrations",
);
const client = postgres(url, { max: 1, onnotice: () => {} });

/**
 * Every page that reads `settings` expects row 1. Only the dev seed used to
 * insert it, and the seed refuses to run in production, so a fresh production
 * database had none and /admin/ustawienia failed. This inserts it once, and
 * never touches an existing row: after the first run the couple's values in
 * /admin/ustawienia are the source of truth. Couple names start empty (the
 * settings form requires them on the first save), the wedding date comes from
 * WEDDING_DATE, and `site_ready` defaults to off, so guests see only the
 * "coming soon" page until the couple switches it on.
 */
async function ensureSettingsRow() {
  const configured = process.env.WEDDING_DATE?.trim();
  const weddingDate =
    configured && /^\d{4}-\d{2}-\d{2}$/.test(configured)
      ? configured
      : new Date().toISOString().slice(0, 10);
  const inserted = await client`
    INSERT INTO settings (id, couple_names, wedding_date, table_qr_token)
    VALUES (1, '', ${weddingDate}, ${generateToken()})
    ON CONFLICT (id) DO NOTHING
    RETURNING id`;
  if (inserted.length > 0) {
    console.info(
      `[migrate] created the settings row (wedding date ${weddingDate}${configured ? "" : ", WEDDING_DATE not set: today, change it in /admin/ustawienia"})`,
    );
  }
}

try {
  await migrate(drizzle(client), { migrationsFolder });
  console.info(`[migrate] applied migrations from ${migrationsFolder}`);
  await ensureSettingsRow();
} finally {
  await client.end();
}
