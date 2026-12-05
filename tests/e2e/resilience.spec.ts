import { test, expect, type Page } from "@playwright/test";
import { seedBag } from "./helpers/bag";

const g = (page: Page) => page.evaluate(() => (window as unknown as { __journey: { g: number } }).__journey.g);
const scrollToG = (page: Page, target: number) =>
  page.evaluate((target) => {
    const ids = ["hero", "pieces", "solve", "range", "finishes", "desk", "buy"];
    const el = document.querySelector<HTMLElement>(`[data-section="${ids[Math.floor(target)]}"]`)!;
    const next = document.querySelector<HTMLElement>(`[data-section="${ids[Math.floor(target) + 1]}"]`);
    const start = el.getBoundingClientRect().top + scrollY;
    const end = next ? next.getBoundingClientRect().top + scrollY : start + el.offsetHeight;
    window.scrollTo(0, start + (end - start) * (target % 1));
  }, target);

test("a 3D file that fails to load falls back to stills instead of an error page", async ({ page }) => {
  await page.route("**/models/cubie.glb", (r) => r.abort());
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "still", { timeout: 15_000 });
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Pick yours." })).toBeAttached();
  await page.goto("/#buy");
  await page.locator("#buy").getByRole("radio", { name: /skewb/ }).check();
  await page.locator("#buy").getByRole("button", { name: /Add to bag/ }).click();
  await expect(page.getByTestId("bag-count")).toHaveText("1");
});

test("reloading mid-page keeps you in the same place", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
  await scrollToG(page, 5.4);
  await page.waitForTimeout(800);
  const before = await g(page);
  expect(before).toBeGreaterThan(5.2);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
  await page.waitForTimeout(800);
  expect(Math.abs((await g(page)) - before)).toBeLessThan(0.1);
});

test("rotating a phone keeps you in the same section", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
  await scrollToG(page, 3.5);
  await page.waitForTimeout(800);
  const before = await g(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1000);
  expect(Math.abs((await g(page)) - before)).toBeLessThan(0.1);
});

test("the mouse wheel scrolls the open bag, not the page behind it", async ({ page }) => {
  await seedBag(page, ["c2", "c3", "c4", "c5", "pyraminx", "skewb", "megaminx", "mirror"].map((productId) => ({ productId, finish: productId === "c3" ? "black" : "standard", qty: 1 })));
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
  await page.getByRole("button", { name: /^Bag/ }).click();
  const bag = page.getByRole("dialog", { name: "Your bag" });
  await expect(bag).toBeVisible();
  const list = bag.locator("ul").first();
  const box = (await list.boundingBox())!;
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(600);
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollY)).toBe(y0);
});
