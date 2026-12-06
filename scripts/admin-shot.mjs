// Dev-only: screenshot admin pages as the local check account (.env.dev-admin).
//   node scripts/admin-shot.mjs [--out dir] [--themes light,dark] [--sizes 1440x900,390x844] [/admin /admin/zaproszenia ...]
// Needs `pnpm dev` running on APP_URL (default http://localhost:3000). Not bundled, not shipped.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";

const env = Object.fromEntries(
  readFileSync(".env.dev-admin", "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const [value] = args.splice(i, 2).slice(1);
  return value;
};
const base = process.env.APP_URL ?? "http://localhost:3000";
const out = opt("out", ".impeccable/review/shots");
const themes = opt("themes", "light,dark").split(",");
const sizes = opt("sizes", "1440x900,390x844").split(",");
const pages = args.length ? args : ["/admin"];
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext();
const login = await context.newPage();
await login.goto(`${base}/admin/login`);
await login.fill('input[name="email"]', env.DEV_ADMIN_EMAIL);
await login.fill('input[name="password"]', env.DEV_ADMIN_PASSWORD);
await Promise.all([
  login.waitForURL((u) => !u.pathname.endsWith("/login"), { timeout: 30000 }),
  login.click('button[type="submit"]'),
]);
await login.close();

const host = new URL(base).hostname;
for (const theme of themes) {
  await context.addCookies([
    { name: "admin_theme", value: theme, domain: host, path: "/" },
  ]);
  for (const size of sizes) {
    const [width, height] = size.split("x").map(Number);
    const page = await context.newPage();
    await page.setViewportSize({ width, height });
    for (const path of pages) {
      await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
      const file = join(
        out,
        `${path.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "root"}-${theme}-${size}.png`,
      );
      await page.screenshot({ path: file });
      console.log(file);
    }
    await page.close();
  }
}
await browser.close();
