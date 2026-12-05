import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // `server-only` throws outside the react-server condition.
      "server-only": path.resolve(
        import.meta.dirname,
        "scripts/server-only-noop.mjs",
      ),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    env: {
      TZ: "Europe/Warsaw",
      DOMAIN: "wesele.test",
      APP_URL: "https://wesele.test",
      DATABASE_URL: "postgres://test:test@localhost:5432/test",
      BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-00",
      GUEST_SESSION_SECRET: "test-secret-test-secret-test-secret-11",
      EMAIL_FROM: "test@wesele.test",
    },
  },
});
