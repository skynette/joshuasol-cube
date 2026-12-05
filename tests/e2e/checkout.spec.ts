import { test, expect, type Page } from "@playwright/test";
import { seedBag, CONTACT } from "./helpers/bag";

async function fillContact(page: Page) {
  await page.getByLabel("Email").fill(CONTACT.email);
  await page.getByLabel("Full name").fill(CONTACT.fullName);
  await page.getByLabel("Street address").fill(CONTACT.address1);
  await page.getByLabel("Town or city").fill(CONTACT.city);
  await page.getByLabel("Postcode").fill(CONTACT.postcode);
  await page.getByLabel("Country").selectOption(CONTACT.country);
}

test.describe("checkout", () => {
  test("goes from details to a confirmed test order", async ({ page }) => {
    await seedBag(page, [{ productId: "c3", finish: "black", qty: 1 }]);
    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: "Where should it go?" })).toBeVisible();

    await page.getByRole("button", { name: "Continue to delivery" }).click();
    const email = page.getByLabel("Email");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    const errId = await email.getAttribute("aria-describedby");
    await expect(page.locator(`[id="${errId}"]`)).toContainText("email address");
    await expect(page.getByText("Enter a town or city")).toBeVisible();

    await fillContact(page);
    await page.getByRole("button", { name: "Continue to delivery" }).click();

    await expect(page.getByRole("heading", { name: "How fast?" })).toBeVisible();
    await expect(page.getByTestId("order-total")).toHaveText("$29.00");
    await page.getByRole("radio", { name: /Express/ }).check();
    await expect(page.getByTestId("order-total")).toHaveText("$39.00");
    await page.getByRole("button", { name: "Continue to payment" }).click();

    await expect(page.getByText("Orders open soon · nothing is charged")).toBeVisible();
    const card = page.getByLabel("Card number");
    await expect(card).toHaveAttribute("readonly", "");
    await expect(card).toHaveValue("4242 4242 4242 4242");
    await page.getByRole("button", { name: /Place order/ }).click();

    await expect(page.getByRole("heading", { name: /You're early/ })).toBeVisible();
    await expect(page.getByTestId("order-number")).toHaveText(/^JSC-[0-9A-HJKMNP-TV-Z]{6}$/);
    const summary = page.getByTestId("order-summary");
    await expect(summary).toContainText("cube 3×3");
    await expect(summary).toContainText("Black");
    await expect(summary).toContainText("$39.00");
    await expect(page.getByTestId("bag-count")).toHaveText("0");
  });

  test("sends nothing anywhere", async ({ page, baseURL }) => {
    const bad: string[] = [];
    // Same-origin GET/HEAD for the app's own files is fine; anything with a body, any other origin,
    // or any URL carrying what the visitor typed is not.
    const typed = [CONTACT.email, encodeURIComponent(CONTACT.email), CONTACT.city, CONTACT.postcode, "Ana"];
    page.on("request", (r) => {
      const bodyless = r.method() === "GET" || r.method() === "HEAD";
      if (!bodyless || r.postData() || !r.url().startsWith(baseURL!) || typed.some((t) => r.url().includes(t)))
        bad.push(`${r.method()} ${r.url()}`);
    });
    await seedBag(page, [{ productId: "c2", finish: "standard", qty: 2 }]);
    await page.goto("/checkout");
    await fillContact(page);
    await page.getByRole("button", { name: "Continue to delivery" }).click();
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(page.getByTestId("order-number")).toBeVisible();
    expect(bad).toEqual([]);
  });

  test("says so when the bag is empty", async ({ page }) => {
    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: "Your bag is empty" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to the cubes/ })).toHaveAttribute("href", "/#buy");
  });

  test("keeps the step and the details through a reload", async ({ page }) => {
    await seedBag(page, [{ productId: "megaminx", finish: "standard", qty: 1 }]);
    await page.goto("/checkout");
    await fillContact(page);
    await page.getByRole("button", { name: "Continue to delivery" }).click();
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await expect(page.getByLabel("Card number")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Card number")).toBeVisible();
    await page.getByRole("button", { name: "Edit details" }).click();
    await expect(page.getByLabel("Town or city")).toHaveValue("Lisbon");
  });

  test("works with the keyboard alone", async ({ page }) => {
    await seedBag(page, [{ productId: "skewb", finish: "standard", qty: 1 }]);
    await page.goto("/checkout");
    const focusName = () => page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name ?? "");
    for (let i = 0; i < 25 && (await focusName()) !== "email"; i++) await page.keyboard.press("Tab");
    expect(await focusName()).toBe("email");
    for (const v of [CONTACT.email, CONTACT.fullName, CONTACT.address1, CONTACT.city, CONTACT.postcode]) {
      await page.keyboard.type(v);
      await page.keyboard.press("Tab");
    }
    expect(await focusName()).toBe("country");
    await page.keyboard.type("Portugal");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "How fast?" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "How fast?" })).toBeFocused();
    for (let i = 0; i < 10 && (await focusName()) !== "delivery"; i++) await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: /Express/ })).toBeChecked();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Orders open soon · nothing is charged")).toBeVisible();
    const placeFocused = () => page.evaluate(() => document.activeElement?.textContent?.includes("Place order") ?? false);
    for (let i = 0; i < 15 && !(await placeFocused()); i++) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("order-number")).toBeVisible();
  });
});
