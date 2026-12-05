import { describe, it, expect } from "vitest";
import { Matrix4, Vector3, Quaternion } from "three";
import { SP, HOMES, parse, invert, SCRAMBLE, SOLVE, cubieMatrices, movesDone, explodeOffset } from "@/cube/moves";

function decompose(m: Matrix4) {
  const p = new Vector3(), q = new Quaternion(), s = new Vector3();
  m.decompose(p, q, s);
  return { p, q };
}

function isSolved(ms: Matrix4[]) {
  return ms.every((m, i) => {
    const { p, q } = decompose(m);
    return p.distanceTo(HOMES[i]) < 1e-6 && Math.abs(Math.abs(q.w) - 1) < 1e-6;
  });
}

describe("moves", () => {
  it("has 26 cubies with no core", () => {
    expect(HOMES).toHaveLength(26);
    expect(HOMES.some((h) => h.lengthSq() === 0)).toBe(false);
    expect(HOMES.every((h) => [h.x, h.y, h.z].every((c) => [-SP, 0, SP].some((v) => Math.abs(v - c) < 1e-9)))).toBe(true);
  });

  it("parses move notation", () => {
    expect(parse("R2 D' F")).toEqual([{ face: "R", turns: 2 }, { face: "D", turns: -1 }, { face: "F", turns: 1 }]);
  });

  it("inverts a sequence", () => {
    expect(invert(parse("R U2 F'"))).toEqual(parse("F U2 R'"));
  });

  it("solves in twenty moves", () => {
    expect(SCRAMBLE).toHaveLength(20);
    expect(SOLVE).toEqual(invert(SCRAMBLE));
  });

  it("starts and ends solved", () => {
    expect(isSolved(cubieMatrices(0))).toBe(true);
    expect(isSolved(cubieMatrices(1))).toBe(true);
  });

  it("is scrambled in the hold", () => {
    expect(isSolved(cubieMatrices(0.45))).toBe(false);
  });

  it("counts solve moves only once the solve starts", () => {
    expect(movesDone(0)).toBe(0);
    expect(movesDone(0.49)).toBe(0);
    expect(movesDone(1)).toBe(20);
    const mid = movesDone(0.75);
    expect(mid).toBeGreaterThanOrEqual(9);
    expect(mid).toBeLessThanOrEqual(11);
  });

  it("is pure", () => {
    const a = cubieMatrices(0.63), b = cubieMatrices(0.63);
    a.forEach((m, i) => expect(m.equals(b[i])).toBe(true));
  });

  it("moves only one layer per turn", () => {
    // early in the scramble only the first move's layer (R2, x > 0) has moved
    const ms = cubieMatrices(0.01);
    ms.forEach((m, i) => {
      const { p } = decompose(m);
      if (HOMES[i].x < 0.5 * SP) expect(p.distanceTo(HOMES[i])).toBeLessThan(1e-9);
    });
  });

  it("explodes outward from home and not at all at zero", () => {
    expect(explodeOffset(HOMES[0], 0, 0).length()).toBe(0);
    const h = new Vector3(SP, SP, SP);
    const o = explodeOffset(h, 1, 3);
    expect(o.dot(h)).toBeGreaterThan(0);
    expect(explodeOffset(h, 1, 3).equals(o)).toBe(true);
  });
});
