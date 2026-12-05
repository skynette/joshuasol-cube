import { test, expect, type Page } from "@playwright/test";

const g = (page: Page) => page.evaluate(() => (window as unknown as { __journey: { g: number } }).__journey.g);

async function scrollToSection(page: Page, id: string, local: number) {
  await page.evaluate(([id, local]) => {
    const el = document.querySelector(`[data-section="${id}"]`) as HTMLElement;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + el.offsetHeight * (local as number));
  }, [id, local] as const);
  await page.waitForTimeout(400);
}

test.describe("scroll journey", () => {
  test("shows the poster first and then the live stage", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("hero-poster")).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
  });

  test("counts the solve to twenty", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
    await scrollToSection(page, "solve", 0.1);
    await expect(page.getByTestId("move-count")).toHaveText("0");
    await scrollToSection(page, "solve", 0.85);
    await expect(page.getByTestId("move-count")).toHaveText("20");
  });

  test("g only grows while scrolling down", async ({ page }) => {
    await page.goto("/");
    let last = await g(page);
    for (let i = 0; i < 30; i++) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(120);
      const now = await g(page);
      expect(now).toBeGreaterThanOrEqual(last - 1e-6);
      last = now;
    }
    expect(last).toBeGreaterThan(2);
  });

  test("arriving at #range puts the journey where scrolling there would", async ({ page }) => {
    await page.goto("/#range");
    await page.waitForTimeout(800);
    const arrived = await g(page);
    expect(arrived).toBeGreaterThan(2.95);
    expect(arrived).toBeLessThan(3.05);
  });
});
