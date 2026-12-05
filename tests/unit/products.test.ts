import { describe, it, expect } from "vitest";
import { PRODUCTS, getProduct, FINISHES } from "@/data/products";
import { formatCents } from "@/lib/money";

describe("products", () => {
  it("lists the range in lineup order", () => {
    expect(PRODUCTS.map((p) => p.id)).toEqual(["c2", "c3", "c4", "c5", "pyraminx", "skewb", "megaminx", "mirror"]);
  });

  it("prices every cube in cents as the spec says", () => {
    const price = Object.fromEntries(PRODUCTS.map((p) => [p.id, p.priceCents]));
    expect(price).toEqual({ c2: 1400, c3: 2400, c4: 3400, c5: 4400, pyraminx: 1800, skewb: 1800, megaminx: 3400, mirror: 2200 });
  });

  it("gives only the 3x3 the four finishes", () => {
    for (const p of PRODUCTS) {
      if (p.id === "c3") expect(p.finishes).toEqual(["classic", "stickerless", "black", "white"]);
      else expect(p.finishes).toEqual(["standard"]);
    }
    for (const f of ["classic", "stickerless", "black", "white", "standard"] as const) expect(FINISHES[f].label).toBeTruthy();
  });

  it("counts pieces correctly", () => {
    const pieces = Object.fromEntries(PRODUCTS.map((p) => [p.id, p.pieces]));
    expect(pieces).toEqual({ c2: 8, c3: 26, c4: 56, c5: 98, pyraminx: 14, skewb: 14, megaminx: 62, mirror: 26 });
  });

  it("never uses a trademarked cube name", () => {
    for (const p of PRODUCTS) expect(`${p.name} ${p.blurb}`).not.toMatch(/rubik/i);
  });

  it("points each product at its model and thumbnail", () => {
    for (const p of PRODUCTS) {
      expect(p.model).toBe(`/models/${p.id}.glb`);
      expect(p.thumb).toBe(`/stills/thumb-${p.id}.webp`);
    }
  });

  it("returns undefined for an unknown id", () => {
    expect(getProduct("nope")).toBeUndefined();
    expect(getProduct("c3")?.name).toBe("cube 3×3");
  });
});

describe("formatCents", () => {
  it("formats dollars with two decimals", () => {
    expect(formatCents(2400)).toBe("$24.00");
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(123456)).toBe("$1,234.56");
  });
});
