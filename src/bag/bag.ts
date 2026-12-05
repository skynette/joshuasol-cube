import { z } from "zod";
import { getProduct, type FinishId, type ProductId } from "@/data/products";

export type Line = { productId: ProductId; finish: FinishId; qty: number };
export type BagAction =
  | { type: "add"; productId: ProductId; finish: FinishId }
  | { type: "setQty"; key: string; qty: number }
  | { type: "remove"; key: string }
  | { type: "clear" };

export const BAG_KEY = "joshuasol.bag.v1";
export const MAX_QTY = 9;

export const lineKey = (l: Pick<Line, "productId" | "finish">) => `${l.productId}:${l.finish}`;
const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.round(n)));
const valid = (productId: string, finish: string) => !!getProduct(productId)?.finishes.includes(finish as FinishId);

export function bagReducer(lines: Line[], a: BagAction): Line[] {
  switch (a.type) {
    case "add": {
      if (!valid(a.productId, a.finish)) return lines;
      const k = lineKey(a);
      if (lines.some((l) => lineKey(l) === k)) return lines.map((l) => (lineKey(l) === k ? { ...l, qty: clampQty(l.qty + 1) } : l));
      return [...lines, { productId: a.productId, finish: a.finish, qty: 1 }];
    }
    case "setQty":
      if (!Number.isFinite(a.qty)) return lines;
      return lines.map((l) => (lineKey(l) === a.key ? { ...l, qty: clampQty(a.qty) } : l));
    case "remove":
      return lines.filter((l) => lineKey(l) !== a.key);
    case "clear":
      return [];
  }
}

export const subtotalCents = (lines: Line[]) => lines.reduce((s, l) => s + (getProduct(l.productId)?.priceCents ?? 0) * l.qty, 0);
export const countItems = (lines: Line[]) => lines.reduce((s, l) => s + l.qty, 0);

const Stored = z.object({ v: z.literal(1), lines: z.array(z.unknown()) });
const StoredLine = z.object({ productId: z.string(), finish: z.string(), qty: z.number().finite() });

/** Reads whatever is in storage and keeps only lines that still make sense. Never throws. */
export function loadBag(raw: string | null): Line[] {
  if (!raw) return [];
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return []; }
  const parsed = Stored.safeParse(data);
  if (!parsed.success) return [];
  const out: Line[] = [];
  for (const item of parsed.data.lines) {
    const l = StoredLine.safeParse(item);
    if (!l.success || !valid(l.data.productId, l.data.finish)) continue;
    const line = { productId: l.data.productId as ProductId, finish: l.data.finish as FinishId, qty: clampQty(l.data.qty) };
    if (!out.some((o) => lineKey(o) === lineKey(line))) out.push(line);
  }
  return out;
}

export const saveBag = (lines: Line[]) => JSON.stringify({ v: 1, lines });
