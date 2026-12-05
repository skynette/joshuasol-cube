import { describe, it, expect } from "vitest";
import { poseAt, TRACKS, SECTIONS, type Layout } from "@/journey/tracks";

const anchors: Record<string, [number, number, number]> = {
  "slot-c3": [5, -2, 0],
  "finish-stage": [-1, 0, 0],
  "desk-spot": [0.5, -1, 0],
  "buy-stage": [2, 0.5, 0],
  "pieces-top": [0, 2.4, 0],
  "solve-top": [0, 2.5, 0],
};
const resolve = (id: string) => anchors[id] ?? [0, 0, 0];
const LAYOUTS: Layout[] = ["landscape", "portrait"];

describe("journey tracks", () => {
  it("has one section per page block", () => {
    expect(SECTIONS).toEqual(["hero", "pieces", "solve", "range", "finishes", "desk", "buy"]);
  });

  it("never cuts: every 0.001 of scroll moves the cube only a little", () => {
    for (const layout of LAYOUTS) {
      let prev = poseAt(0, layout, resolve);
      for (let i = 1; i <= 7000; i++) {
        const g = i / 1000;
        const cur = poseAt(g, layout, resolve);
        const d = Math.hypot(cur.pos[0] - prev.pos[0], cur.pos[1] - prev.pos[1], cur.pos[2] - prev.pos[2]);
        expect(d, `${layout} pos jump at g=${g}`).toBeLessThan(0.2);
        expect(Math.abs(cur.scale - prev.scale), `${layout} scale jump at g=${g}`).toBeLessThan(0.02);
        for (let k = 0; k < 3; k++) expect(Math.abs(cur.rot[k] - prev.rot[k]), `${layout} rot jump at g=${g}`).toBeLessThan(0.05);
        for (const f of ["explode", "solve", "lid", "boxOpacity"] as const)
          expect(Math.abs(cur[f] - prev[f]), `${layout} ${f} jump at g=${g}`).toBeLessThan(0.05);
        prev = cur;
      }
    }
  });

  it("is pure", () => {
    expect(poseAt(3.4, "landscape", resolve)).toEqual(poseAt(3.4, "landscape", resolve));
  });

  it("lands on DOM anchors", () => {
    for (const layout of LAYOUTS) {
      const key = TRACKS[layout].find((k) => !Array.isArray(k.at) && k.at.anchor === "slot-c3")!;
      expect(key).toBeTruthy();
      expect(poseAt(key.g, layout, resolve).pos).toEqual([5, -2, 0]);
    }
  });

  it("on phones, sits the cube in the space above the pieces and solve copy", () => {
    for (const g of [1.15, 1.45, 1.6, 1.9]) expect(poseAt(g, "portrait", resolve).pos, `g=${g}`).toEqual([0, 2.4, 0]);
    for (const g of [2.05, 2.66, 2.95]) expect(poseAt(g, "portrait", resolve).pos, `g=${g}`).toEqual([0, 2.5, 0]);
  });

  it("uses different keyframes for portrait", () => {
    expect(poseAt(1.5, "portrait", resolve).pos).not.toEqual(poseAt(1.5, "landscape", resolve).pos);
  });

  it("clamps at both ends", () => {
    expect(poseAt(-1, "landscape", resolve)).toEqual(poseAt(0, "landscape", resolve));
    expect(poseAt(99, "landscape", resolve)).toEqual(poseAt(7, "landscape", resolve));
  });

  it("opens the box in the hero and clears it by the end of the hero", () => {
    for (const layout of LAYOUTS) {
      expect(poseAt(0, layout, resolve).lid).toBe(0);
      expect(poseAt(0, layout, resolve).boxOpacity).toBe(1);
      expect(poseAt(1, layout, resolve).boxOpacity).toBe(0);
      expect(poseAt(1, layout, resolve).lid).toBe(1);
    }
  });

  it("comes apart in pieces and is whole again after", () => {
    for (const layout of LAYOUTS) {
      expect(Math.max(...[1.3, 1.4, 1.5, 1.6].map((g) => poseAt(g, layout, resolve).explode))).toBeGreaterThan(0.9);
      expect(poseAt(2, layout, resolve).explode).toBe(0);
    }
  });

  it("scrambles and solves across the solve section and stays solved", () => {
    for (const layout of LAYOUTS) {
      expect(poseAt(2, layout, resolve).solve).toBe(0);
      expect(poseAt(3, layout, resolve).solve).toBe(1);
      expect(poseAt(6.5, layout, resolve).solve).toBe(1);
    }
  });
});
