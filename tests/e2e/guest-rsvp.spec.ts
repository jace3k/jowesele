import { expect, test } from "@playwright/test";

test("landing page renders in Polish", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("lub wpisz kod z zaproszenia")).toBeVisible();
});

test("health endpoint reports ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
});

// TODO(guest-flow): open /g/<seeded token> → personalized home → fill RSVP → confirmation.
test.fixme("guest can submit RSVP via invitation link", async () => {});
