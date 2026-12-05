import type { Page } from "@playwright/test";

/** Puts lines in the bag once per test (survives reloads without re-seeding after checkout clears it). */
export async function seedBag(page: Page, lines: { productId: string; finish: string; qty: number }[]) {
  await page.addInitScript((value) => {
    if (sessionStorage.getItem("__seeded")) return;
    sessionStorage.setItem("__seeded", "1");
    localStorage.setItem("joshuasol.bag.v1", value);
  }, JSON.stringify({ v: 1, lines }));
}

export const CONTACT = {
  email: "ana@example.com", fullName: "Ana Lima", address1: "12 Rua Nova", city: "Lisbon", postcode: "1100-148", country: "Portugal",
};
