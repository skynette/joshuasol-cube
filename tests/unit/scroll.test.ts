import { describe, it, expect } from "vitest";
import { gFromScroll, entryFrom, scrollForG, type Bounds } from "@/journey/scroll";
import { cameraFor } from "@/journey/camera";
import { poseAt } from "@/journey/tracks";
import cams from "../../public/scene/cameras.json";

const B: Bounds = [
  { start: 0, end: 2000 },
  { start: 2000, end: 4000 },
  { start: 4000, end: 7000 },
];

describe("entryFrom", () => {
  it("runs from 0 with the section top at the viewport bottom to 1 with it at the top", () => {
    expect(entryFrom(0, 800, 1000)).toBe(0);
    expect(entryFrom(200, 800, 1000)).toBe(0);
    expect(entryFrom(600, 800, 1000)).toBeCloseTo(0.5);
    expect(entryFrom(1000, 800, 1000)).toBe(1);
    expect(entryFrom(5000, 800, 1000)).toBe(1);
  });
});

describe("scrollForG", () => {
  it("is the inverse of gFromScroll", () => {
    for (const g of [0, 0.5, 1, 1.25, 2.9]) expect(gFromScroll(scrollForG(g, B), B)).toBeCloseTo(g);
    expect(scrollForG(1.5, B)).toBe(3000);
  });
  it("clamps to the page", () => {
    expect(scrollForG(-1, B)).toBe(0);
    expect(scrollForG(99, B)).toBe(7000);
  });
});

describe("gFromScroll", () => {
  it("maps each section's top-to-next-top span onto index + progress", () => {
    expect(gFromScroll(0, B)).toBe(0);
    expect(gFromScroll(1000, B)).toBe(0.5);
    expect(gFromScroll(2000, B)).toBe(1);
    expect(gFromScroll(5500, B)).toBe(2.5);
  });
  it("is continuous at section boundaries and clamps past the ends", () => {
    expect(Math.abs(gFromScroll(1999.9, B) - gFromScroll(2000.1, B))).toBeLessThan(0.001);
    expect(gFromScroll(-50, B)).toBe(0);
    expect(gFromScroll(99999, B)).toBe(3);
  });
  it("returns 0 with no sections", () => {
    expect(gFromScroll(500, [])).toBe(0);
  });
});

describe("cameraFor", () => {
  it("matches the camera Blender rendered the posters with", () => {
    for (const [aspect, spec] of [[16 / 9, cams.hero], [cams.heroPortrait.aspect, cams.heroPortrait]] as const) {
      const c = cameraFor(aspect);
      expect(c.fov).toBe(spec.fov);
      c.position.forEach((v, i) => expect(v).toBeCloseTo(spec.position[i], 4));
      c.target.forEach((v, i) => expect(v).toBeCloseTo(spec.target[i], 4));
    }
  });
  it("backs away on narrow screens so the cube never overflows the width", () => {
    expect(cameraFor(0.46).position[2]).toBeGreaterThan(cameraFor(1.6).position[2]);
    expect(cameraFor(2.4).position[2]).toBe(cameraFor(1.6).position[2]);
  });
});

describe("anchor fit", () => {
  it("multiplies an anchor key's scale by the anchor's size", () => {
    const small = poseAt(3.6, "landscape", () => [1, 1, 0, 0.5]);
    const big = poseAt(3.6, "landscape", () => [1, 1, 0, 1]);
    expect(small.scale).toBeCloseTo(big.scale * 0.5, 6);
  });
});
