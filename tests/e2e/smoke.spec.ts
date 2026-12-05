import { test, expect } from "@playwright/test";

test("home shows the joshuasol wordmark and title", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("joshuasol");
  await expect(page).toHaveTitle(/joshuasol cube/);
});
