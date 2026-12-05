// Shared, mutable journey state. Written by scroll and UI handlers, read inside useFrame,
// so nothing re-renders React per frame.
import type { Layout } from "./tracks";
import type { FinishId, ProductId } from "@/data/products";

export const state = {
  g: 0,
  layout: "landscape" as Layout,
  selected: null as ProductId | null, // tapped in the range
  buyPick: "c3" as ProductId, // chosen in the buy section
  finish: "classic" as FinishId,
  spin: [0, 0] as [number, number],
  reduced: false,
};

export type JourneyState = typeof state;
