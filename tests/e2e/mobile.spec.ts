import { test, expect } from "@playwright/test";

// Phone viewports as Safari actually gives them with its toolbars showing.
const PHONES = [
  { name: "iPhone SE", width: 375, height: 548 },
  { name: "iPhone 13", width: 390, height: 664 },
  { name: "iPhone Pro Max", width: 430, height: 740 },
];

for (const vp of PHONES) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

    test("no section clips its own copy or controls", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
      const ids = await page.locator("[data-section]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.section!));
      for (const id of ids) {
        // land where the section's panel is pinned, then measure what falls outside it
        await page.evaluate((id) => {
          const sec = document.querySelector<HTMLElement>(`[data-section="${id}"]`)!;
          window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY + 2);
        }, id);
        await page.waitForTimeout(400);
        const clipped = await page.evaluate((id) => {
          const sec = document.querySelector<HTMLElement>(`[data-section="${id}"]`)!;
          const panel = sec.firstElementChild as HTMLElement;
          const box = panel.getBoundingClientRect();
          const bottom = Math.min(box.bottom, innerHeight);
          return [...panel.querySelectorAll<HTMLElement>("h1,h2,h3,p,button,a,label")]
            .filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden" && !el.closest("[inert],[hidden],.sr-only"))
            .filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > bottom + 1; })
            .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" bottom ${Math.round(el.getBoundingClientRect().bottom)} > ${Math.round(bottom)}`);
        }, id);
        expect(clipped, `${id} at ${vp.width}×${vp.height}`).toEqual([]);
      }
    });

    test("the buy button can be tapped", async ({ page }) => {
      await page.goto("/#buy");
      await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
      await page.waitForTimeout(400);
      const add = page.locator("#buy").getByRole("button", { name: /Add to bag/ });
      // tap where it sits now: tap() would scroll it into view first and hide a clipped button
      const box = (await add.boundingBox())!;
      expect(box.y + box.height, "button bottom inside the screen").toBeLessThanOrEqual(vp.height);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.getByTestId("bag-count")).toHaveText("1");
    });
  });
}
