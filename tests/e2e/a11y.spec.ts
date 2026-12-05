import { test, expect, type Page, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { seedBag, CONTACT } from "./helpers/bag";

async function noSeriousIssues(page: Page, label: string) {
  const r = await new AxeBuilder({ page }).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const report = bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(report, `${label}\n${report.join("\n")}`).toEqual([]);
}

test("home page has no serious or critical axe issues", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", /live|still/);
  await noSeriousIssues(page, "home");
  await page.goto("/#range");
  await page.locator("#range").getByRole("button", { name: /^skewb/ }).click();
  await noSeriousIssues(page, "range focus");
  await page.getByRole("button", { name: /^Bag/ }).click();
  await noSeriousIssues(page, "bag drawer");
});

test("home page in still mode has no serious or critical axe issues", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "still");
  await noSeriousIssues(page, "still");
  await ctx.close();
});

test("every checkout step has no serious or critical axe issues", async ({ page }) => {
  await seedBag(page, [{ productId: "c3", finish: "black", qty: 1 }]);
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: "Where should it go?" })).toBeVisible();
  await noSeriousIssues(page, "details");
  await page.getByRole("button", { name: "Continue to delivery" }).click();
  await noSeriousIssues(page, "details with errors");
  await page.getByLabel("Email").fill(CONTACT.email);
  await page.getByLabel("Full name").fill(CONTACT.fullName);
  await page.getByLabel("Street address").fill(CONTACT.address1);
  await page.getByLabel("Town or city").fill(CONTACT.city);
  await page.getByLabel("Postcode").fill(CONTACT.postcode);
  await page.getByLabel("Country").selectOption(CONTACT.country);
  await page.getByRole("button", { name: "Continue to delivery" }).click();
  await noSeriousIssues(page, "delivery");
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await noSeriousIssues(page, "payment");
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page.getByTestId("order-number")).toBeVisible();
  await noSeriousIssues(page, "confirmation");
});

async function focusShows(page: Page, el: Locator, name: string) {
  await el.scrollIntoViewIfNeeded();
  await page.mouse.click(2, 300); // clear focus without keyboard modality changes on the element
  const box = (await el.boundingBox())!;
  const clip = { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 };
  const before = await page.screenshot({ clip, animations: "disabled" });
  await el.focus();
  await page.keyboard.press("Shift");
  await el.focus();
  const after = await page.screenshot({ clip, animations: "disabled" });
  expect(Buffer.compare(before, after), `${name} shows no focus ring`).not.toBe(0);
}

test("keyboard focus is visible on the controls", async ({ browser }) => {
  // stills mode so the 3D scene doesn't change the pixels between the two screenshots
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the range" })).toBeFocused();
  await expect(page.getByRole("link", { name: "Skip to the range" })).toBeVisible();
  const targets: [Locator, string][] = [
    [page.getByRole("button", { name: /^Bag/ }), "bag button"],
    [page.getByRole("navigation").getByRole("link", { name: "Range" }), "nav link"],
    [page.locator("#range").getByRole("button", { name: /^megaminx/ }), "range card"],
    [page.locator("#finishes").getByRole("radio", { name: "White" }), "finish swatch"],
    [page.locator("#buy").getByRole("radio", { name: /skewb/ }), "buy chip"],
    [page.locator("#buy").getByRole("button", { name: /Add to bag/ }), "add to bag"],
  ];
  for (const [el, name] of targets) await focusShows(page, el, name);
  await ctx.close();
});
