import type { Line } from "@/bag/bag";
import { getProduct, FINISHES } from "@/data/products";

export function lineLabel(l: Line) {
  const p = getProduct(l.productId)!;
  return { name: p.name, finish: l.finish === "standard" ? null : FINISHES[l.finish].label, price: p.priceCents * l.qty };
}
