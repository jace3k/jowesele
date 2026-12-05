import { defineConfig, devices } from "@playwright/test";

/**
 * One smoke e2e test of the guest flow. Expects a running dev DB with seed data
 * (`pnpm db:migrate && pnpm db:seed`). Starts `pnpm dev` unless BASE_URL is given.
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL,
    locale: "pl-PL",
    timezoneId: "Europe/Warsaw",
    trace: "retain-on-failure",
  },
  projects: [{ name: "mobile", use: { ...devices["Pixel 7"] } }],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "pnpm dev",
        url: `${baseURL}/api/health`,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
