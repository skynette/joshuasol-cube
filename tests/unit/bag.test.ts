import { describe, it, expect } from "vitest";
import { bagReducer, subtotalCents, countItems, loadBag, saveBag, lineKey, type Line } from "@/bag/bag";

const add = (lines: Line[], productId: string, finish: string) =>
  bagReducer(lines, { type: "add", productId: productId as Line["productId"], finish: finish as Line["finish"] });

describe("bag reducer", () => {
  it("merges the same cube and finish into one line", () => {
    const b = add(add([], "c3", "classic"), "c3", "classic");
    expect(b).toEqual([{ productId: "c3", finish: "classic", qty: 2 }]);
  });

  it("keeps different finishes on separate lines", () => {
    expect(add(add([], "c3", "classic"), "c3", "black")).toHaveLength(2);
  });

  it("clamps quantity between 1 and 9", () => {
    const b = add([], "c3", "classic");
    const k = lineKey(b[0]);
    expect(bagReducer(b, { type: "setQty", key: k, qty: 0 })[0].qty).toBe(1);
    expect(bagReducer(b, { type: "setQty", key: k, qty: 40 })[0].qty).toBe(9);
    expect(bagReducer(b, { type: "setQty", key: k, qty: Number.NaN })[0].qty).toBe(1);
    let full = b;
    for (let i = 0; i < 12; i++) full = add(full, "c3", "classic");
    expect(full[0].qty).toBe(9);
  });

  it("removes a line and clears the bag", () => {
    const b = add(add([], "c3", "classic"), "c2", "standard");
    expect(bagReducer(b, { type: "remove", key: "c3:classic" })).toEqual([{ productId: "c2", finish: "standard", qty: 1 }]);
    expect(bagReducer(b, { type: "clear" })).toEqual([]);
  });

  it("ignores adds for unknown products or finishes", () => {
    expect(add([], "nope", "classic")).toEqual([]);
    expect(add([], "c2", "black")).toEqual([]);
  });

  it("totals the bag", () => {
    const b = bagReducer(add(add([], "c3", "classic"), "c2", "standard"), { type: "setQty", key: "c3:classic", qty: 2 });
    expect(subtotalCents(b)).toBe(6200);
    expect(countItems(b)).toBe(3);
  });
});

describe("bag persistence", () => {
  it("survives missing or broken storage", () => {
    expect(loadBag(null)).toEqual([]);
    expect(loadBag("{{")).toEqual([]);
    expect(loadBag('"x"')).toEqual([]);
    expect(loadBag('{"v":1,"lines":"nope"}')).toEqual([]);
  });

  it("drops bad lines and clamps quantities", () => {
    const raw = JSON.stringify({ v: 1, lines: [
      { productId: "c3", finish: "classic", qty: -3 },
      { productId: "ghost", finish: "classic", qty: 1 },
      { productId: "c2", finish: "black", qty: 1 },
      { productId: "c4", finish: "standard", qty: "abc" },
      { productId: "c5", finish: "standard", qty: 400 },
    ] });
    expect(loadBag(raw)).toEqual([
      { productId: "c3", finish: "classic", qty: 1 },
      { productId: "c5", finish: "standard", qty: 9 },
    ]);
  });

  it("round-trips", () => {
    const b = add(add([], "c3", "white"), "megaminx", "standard");
    expect(loadBag(saveBag(b))).toEqual(b);
  });
});
