import { test, expect, type Page } from "@playwright/test";

const journey = (page: Page) => page.evaluate(() => (window as unknown as { __journey: Record<string, unknown> }).__journey);
const go = async (page: Page, hash: string) => {
  await page.goto(`/${hash}`);
  await expect(page.locator("html")).toHaveAttribute("data-mode", /live|still/);
};

test.describe("live sections", () => {
  test("picks a cube from the range and adds it to the bag", async ({ page }) => {
    await go(page, "#range");
    await page.getByRole("button", { name: /^pyraminx/ }).click();
    const panel = page.getByRole("region", { name: "pyraminx" });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("$18.00");
    await expect(panel).toContainText("14 pieces");
    await panel.getByRole("button", { name: "Add to bag" }).click();
    await expect(page.getByTestId("bag-count")).toHaveText("1");
    await page.keyboard.press("Escape");
    await panel.getByRole("button", { name: "Back to the range" }).click();
    await expect(panel).toBeHidden();
    expect((await journey(page)).selected).toBeNull();
  });

  test("changes finish with the arrow keys", async ({ page }) => {
    await go(page, "#finishes");
    const sec = page.locator("#finishes");
    await sec.getByRole("radio", { name: "Classic" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(sec.getByRole("radio", { name: "Stickerless" })).toBeChecked();
    expect((await journey(page)).finish).toBe("stickerless");
  });

  test("turns the cube with the keyboard", async ({ page }) => {
    await go(page, "#finishes");
    await page.getByRole("slider", { name: /Turn the cube/ }).focus();
    await page.keyboard.press("ArrowRight");
    const spin = (await journey(page)).spin as number[];
    expect(spin[1]).toBeCloseTo(Math.PI / 12, 5);
  });

  test("buys a black 3×3 from the buy section", async ({ page }) => {
    await go(page, "#buy");
    const sec = page.locator("#buy");
    await sec.getByRole("radio", { name: /cube 3×3/ }).check();
    await sec.getByRole("radio", { name: "Black" }).check();
    await sec.getByRole("button", { name: /Add to bag/ }).click();
    const bag = page.getByRole("dialog", { name: "Your bag" });
    await expect(bag).toBeVisible();
    await expect(bag).toContainText("cube 3×3");
    await expect(bag).toContainText("Black");
  });

  test("only offers finishes for the 3×3", async ({ page }) => {
    await go(page, "#buy");
    const sec = page.locator("#buy");
    await sec.getByRole("radio", { name: /megaminx/ }).check();
    await expect(sec.getByRole("radio", { name: "Black" })).toBeDisabled();
  });

  test("keeps the selection through a rotation to portrait", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await go(page, "#range");
    await page.getByRole("button", { name: /^skewb/ }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await expect(page.getByRole("region", { name: "skewb" })).toBeVisible();
    expect((await journey(page)).layout).toBe("portrait");
  });

  test("does not load range models before you scroll", async ({ page }) => {
    const models: string[] = [];
    page.on("request", (r) => { if (r.url().includes("/models/megaminx.glb")) models.push(r.url()); });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
    await page.waitForTimeout(1000);
    expect(models).toEqual([]);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("shows stills and keeps every feature", async ({ page }) => {
    await go(page, "#finishes");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "still");
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.locator("#finishes").getByRole("radio", { name: "Black" }).check();
    await expect(page.getByTestId("finish-still")).toHaveAttribute("src", /finish-black/);
    await page.goto("/#range");
    await page.getByRole("button", { name: /^megaminx/ }).click();
    await page.getByRole("region", { name: "megaminx" }).getByRole("button", { name: "Add to bag" }).click();
    await expect(page.getByTestId("bag-count")).toHaveText("1");
  });
});

test("a real mouse click picks a finish mid-reveal", async ({ page }) => {
  await go(page, "#finishes");
  await page.waitForTimeout(800);
  const box = (await page.locator("#finishes").getByRole("radio", { name: "Black" }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  expect((await journey(page)).finish).toBe("black");
});
