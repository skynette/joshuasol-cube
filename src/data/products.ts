export type ProductId = "c2" | "c3" | "c4" | "c5" | "pyraminx" | "skewb" | "megaminx" | "mirror";
export type FinishId = "classic" | "stickerless" | "black" | "white" | "standard";

export type Product = {
  id: ProductId;
  name: string;
  short: string;
  priceCents: number;
  pieces: number;
  sizeMm: number;
  weightG: number;
  blurb: string;
  finishes: FinishId[];
  /** Range GLB. The 3×3 is assembled live from /models/cubie.glb, so its entry is nominal. */
  model: string;
  thumb: string;
};

const p = (x: Omit<Product, "model" | "thumb">): Product => ({ ...x, model: `/models/${x.id}.glb`, thumb: `/stills/thumb-${x.id}.webp` });
const STD: FinishId[] = ["standard"];

export const PRODUCTS: Product[] = [
  p({ id: "c2", name: "cube 2×2", short: "2×2", priceCents: 1400, pieces: 8, sizeMm: 50, weightG: 62, finishes: STD,
      blurb: "Eight corners and nothing else. The one you learn on the bus." }),
  p({ id: "c3", name: "cube 3×3", short: "3×3", priceCents: 2400, pieces: 26, sizeMm: 57, weightG: 84,
      finishes: ["classic", "stickerless", "black", "white"],
      blurb: "Twenty-six pieces, tuned to turn light and stop where you mean it to." }),
  p({ id: "c4", name: "cube 4×4", short: "4×4", priceCents: 3400, pieces: 56, sizeMm: 60, weightG: 142, finishes: STD,
      blurb: "No fixed centres, so parity is your problem now." }),
  p({ id: "c5", name: "cube 5×5", short: "5×5", priceCents: 4400, pieces: 98, sizeMm: 63, weightG: 198, finishes: STD,
      blurb: "Ninety-eight pieces for the long Sunday solve." }),
  p({ id: "pyraminx", name: "pyraminx", short: "Pyraminx", priceCents: 1800, pieces: 14, sizeMm: 98, weightG: 76, finishes: STD,
      blurb: "Four faces, four colours, and tips that turn on their own." }),
  p({ id: "skewb", name: "skewb", short: "Skewb", priceCents: 1800, pieces: 14, sizeMm: 57, weightG: 80, finishes: STD,
      blurb: "Looks like a cube, turns around its corners." }),
  p({ id: "megaminx", name: "megaminx", short: "Megaminx", priceCents: 3400, pieces: 62, sizeMm: 70, weightG: 160, finishes: STD,
      blurb: "Twelve faces. The 3×3 grown up into a dodecahedron." }),
  p({ id: "mirror", name: "mirror cube", short: "Mirror", priceCents: 2200, pieces: 26, sizeMm: 57, weightG: 96, finishes: STD,
      blurb: "One colour. Every piece a different size. You solve it by shape." }),
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((x) => x.id === id);
}

export const FINISHES: Record<FinishId, { label: string; swatch: string }> = {
  classic: { label: "Classic", swatch: "conic-gradient(#d91f26 0 25%, #00a85a 0 50%, #0b5bd3 0 75%, #ffd21f 0)" },
  stickerless: { label: "Stickerless", swatch: "conic-gradient(#ff6d00 0 25%, #f2f2ef 0 50%, #00a85a 0 75%, #d91f26 0)" },
  black: { label: "Black", swatch: "#141416" },
  white: { label: "White", swatch: "#f1f1ee" },
  standard: { label: "Standard", swatch: "#cfcfcc" },
};
