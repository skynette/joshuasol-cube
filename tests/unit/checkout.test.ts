import { describe, it, expect } from "vitest";
import { contactSchema, COUNTRIES } from "@/checkout/schema";
import { DELIVERY, deliveryCents, totalCents } from "@/checkout/delivery";
import { orderNumber } from "@/checkout/order";

const good = { email: "ana@example.com", fullName: "Ana Lima", address1: "12 Rua Nova", city: "Lisbon", postcode: "1100-148", country: COUNTRIES[0] };

describe("contact schema", () => {
  it("accepts a complete address", () => {
    expect(contactSchema.safeParse(good).success).toBe(true);
  });

  it("rejects a bad email, an empty city and a junk postcode with plain messages", () => {
    const r = contactSchema.safeParse({ ...good, email: "ana@", city: "  ", postcode: "!!" });
    expect(r.success).toBe(false);
    const errs = Object.fromEntries(r.error!.issues.map((i) => [i.path[0], i.message]));
    expect(errs.email).toMatch(/email/i);
    expect(errs.city).toMatch(/city/i);
    expect(errs.postcode).toMatch(/postcode/i);
  });

  it("rejects a country outside the list and a one-letter name", () => {
    const r = contactSchema.safeParse({ ...good, country: "Atlantis", fullName: "A" });
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toContain("country");
    expect(paths).toContain("fullName");
  });
});

describe("delivery", () => {
  it("charges standard under 50 dollars and nothing from 50", () => {
    expect(deliveryCents("standard", 4999)).toBe(500);
    expect(deliveryCents("standard", 5000)).toBe(0);
  });
  it("always charges express", () => {
    expect(deliveryCents("express", 9000)).toBe(1500);
    expect(DELIVERY.express.cents).toBe(1500);
  });
  it("adds delivery to the total", () => {
    expect(totalCents(2400, "express")).toBe(3900);
    expect(totalCents(6200, "standard")).toBe(6200);
  });
});

describe("order number", () => {
  it("is JSC- plus six Crockford base32 characters", () => {
    expect(orderNumber(() => 0)).toBe("JSC-000000");
    expect(orderNumber(() => 0.99999)).toBe("JSC-ZZZZZZ");
    for (let i = 0; i < 50; i++) expect(orderNumber()).toMatch(/^JSC-[0-9A-HJKMNP-TV-Z]{6}$/);
  });
});
