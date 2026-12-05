import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * Shared Drizzle client (postgres.js driver). Used by the Next.js server, the
 * worker and CLI scripts — keep it free of Next-specific imports.
 * The global cache prevents connection leaks on dev hot reload.
 */
const globalForDb = globalThis as unknown as {
  pgClient?: ReturnType<typeof postgres>;
};

export const pgClient =
  globalForDb.pgClient ??
  postgres(env.DATABASE_URL, {
    max: 10,
    onnotice: () => {},
    // Keep timestamps as UTC Dates; session TZ only affects ::text casts.
    connection: { TimeZone: "UTC" },
  });

if (env.NODE_ENV !== "production") globalForDb.pgClient = pgClient;

export const db = drizzle(pgClient, { schema });
export type Db = typeof db;
export { schema };
