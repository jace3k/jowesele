import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/**
 * Applies committed SQL migrations. Runs in the one-off `migrate` compose
 * service (MIGRATIONS_DIR=/app/migrations) and locally via `pnpm db:migrate`.
 */
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const migrationsFolder = path.resolve(
  process.env.MIGRATIONS_DIR ?? "src/db/migrations",
);
const client = postgres(url, { max: 1, onnotice: () => {} });

try {
  await migrate(drizzle(client), { migrationsFolder });
  console.info(`[migrate] applied migrations from ${migrationsFolder}`);
} finally {
  await client.end();
}
