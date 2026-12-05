import { defineConfig } from "drizzle-kit";

// drizzle-kit does not load .env itself.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env (CI / container): rely on the real environment
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  // pg-boss and the rate limiter own their own schemas/tables.
  schemaFilter: ["public"],
  tablesFilter: ["!rate_limit*"],
  strict: true,
  verbose: true,
});
