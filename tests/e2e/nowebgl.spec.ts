import { test, expect } from "@playwright/test";

test.use({ launchOptions: { args: ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"] } });

test("falls back to stills without WebGL", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "still");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByTestId("hero-poster")).toBeVisible();
  await page.goto("/#buy");
  await page.getByRole("radio", { name: /skewb/ }).check();
  await page.getByRole("button", { name: /Add to bag/ }).click();
  await expect(page.getByTestId("bag-count")).toHaveText("1");
});
