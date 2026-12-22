import { expect, test } from "@playwright/test";

test("signed-out visitors are sent to the login page", async ({ page }) => {
  await page.goto("/finance");
  await expect(page).toHaveURL(/\/login\?next=%2Ffinance$/);
  await expect(page.getByRole("heading", { name: /Hi there/ })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send login link" })).toBeVisible();
});

test("the root redirects to the login page when signed out", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

test("the web app manifest is served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/inbox");
});

test("the habits tab is protected like the rest of the app", async ({ page }) => {
  await page.goto("/habits");
  await expect(page).toHaveURL(/\/login\?next=%2Fhabits$/);
});
