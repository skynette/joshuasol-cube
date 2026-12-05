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

test.describe("phone layout", () => {
  test.use({ viewport: { width: 393, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test("the cube's space in pieces and solve sits above the copy", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
    for (const id of ["pieces", "solve"]) {
      await page.evaluate((id) => {
        const sec = document.querySelector<HTMLElement>(`[data-section="${id}"]`)!;
        window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY + innerHeight * 0.4);
      }, id);
      await page.waitForTimeout(300);
      const r = await page.evaluate((id) => {
        const a = document.querySelector<HTMLElement>(`[data-anchor="${id}-top"]`);
        const h2 = document.querySelector<HTMLElement>(`[data-section="${id}"] h2`)!;
        const header = document.querySelector<HTMLElement>("header")!;
        if (!a) return null;
        const b = a.getBoundingClientRect();
        // a turned cube's outline is up to ~1.4× its face: that much room must clear the heading and the header
        const reach = (b.height * 1.4) / 2, mid = b.top + b.height / 2;
        return { bottom: mid + reach, h2Top: h2.getBoundingClientRect().top, top: mid - reach, headerBottom: header.getBoundingClientRect().bottom, size: b.height };
      }, id);
      expect(r, `${id} anchor`).not.toBeNull();
      expect(r!.bottom, `${id}: cube reaches into the heading`).toBeLessThanOrEqual(r!.h2Top);
      expect(r!.top, `${id}: cube reaches under the header`).toBeGreaterThanOrEqual(r!.headerBottom - 8);
      expect(r!.size, `${id}: cube too small`).toBeGreaterThan(120);
    }
  });

  test("the checkout summary scrolls away instead of covering the form", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("joshuasol.bag.v1", JSON.stringify({ v: 1, lines: [{ productId: "c3", finish: "classic", qty: 1 }] })));
    await page.goto("/checkout");
    // scroll so the email field sits just under the header, where a sticky card would sit
    const email = page.getByLabel("Email");
    await email.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 160));
    await page.waitForTimeout(200);
    const covered = await email.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit === el || el.contains(hit) ? null : hit?.closest("aside")?.getAttribute("aria-label") ?? hit?.tagName;
    });
    expect(covered).toBeNull();
  });

  test("each checkout step, and the confirmation, opens at the top", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("joshuasol.bag.v1", JSON.stringify({ v: 1, lines: [{ productId: "c3", finish: "classic", qty: 1 }] })));
    await page.goto("/checkout");
    await page.getByLabel("Email").fill("ana@example.com");
    await page.getByLabel("Full name").fill("Ana Lima");
    await page.getByLabel("Street address").fill("12 Rua Nova");
    await page.getByLabel("Town or city").fill("Lisbon");
    await page.getByLabel("Postcode").fill("1100-148");
    await page.getByLabel("Country").selectOption("Portugal");
    const atTop = () => page.evaluate(() => window.scrollY);
    await page.getByRole("button", { name: "Continue to delivery" }).tap();
    await expect(page.getByRole("heading", { name: "How fast?" })).toBeVisible();
    await expect.poll(atTop).toBeLessThan(2);
    await page.getByRole("button", { name: "Continue to payment" }).tap();
    await expect(page.getByRole("button", { name: /Place order/ })).toBeVisible();
    await expect.poll(atTop).toBeLessThan(2);
    await page.getByRole("button", { name: /Place order/ }).tap();
    await expect(page.getByRole("heading", { name: /You're early/ })).toBeVisible();
    await expect.poll(atTop).toBeLessThan(2);
  });
});
