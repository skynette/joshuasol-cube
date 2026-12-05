// The four 3×3 finishes, matching the Blender materials in blender/pieces.py.
import { MeshPhysicalMaterial, MeshStandardMaterial, TextureLoader, SRGBColorSpace, type Texture } from "three";
import type { Face } from "./moves";
import type { FinishId } from "@/data/products";

export const COL: Record<Face, string> = { U: "#f2f2ef", D: "#ffd21f", F: "#00a85a", B: "#0b5bd3", R: "#d91f26", L: "#ff6d00" };
export type Look = { body: MeshStandardMaterial; stickers: Record<Face, MeshPhysicalMaterial>; tile: boolean; logo: "dark" | "light" };
export type CubeFinish = Exclude<FinishId, "standard">;

const body = (color: string, roughness: number) => new MeshStandardMaterial({ color, roughness, metalness: 0 });
const sticker = (color: string, roughness: number, clearcoat = 0) =>
  new MeshPhysicalMaterial({ color, roughness, metalness: 0, clearcoat, clearcoatRoughness: 0.08 });
const each = (f: (c: string) => MeshPhysicalMaterial) =>
  Object.fromEntries((Object.keys(COL) as Face[]).map((k) => [k, f(COL[k])])) as Record<Face, MeshPhysicalMaterial>;
const same = (m: MeshPhysicalMaterial) => Object.fromEntries((Object.keys(COL) as Face[]).map((k) => [k, m])) as Record<Face, MeshPhysicalMaterial>;

let looks: Record<CubeFinish, Look> | null = null;
export function getLooks(): Record<CubeFinish, Look> {
  looks ??= {
    classic: { body: body("#121214", 0.34), stickers: each((c) => sticker(c, 0.24, 0.35)), tile: false, logo: "dark" },
    stickerless: { body: body("#17171a", 0.4), stickers: each((c) => sticker(c, 0.32)), tile: true, logo: "dark" },
    black: { body: body("#0c0c0e", 0.45), stickers: same(sticker("#1c1c1f", 0.12, 0.6)), tile: false, logo: "light" },
    white: { body: body("#e9e9e6", 0.38), stickers: same(sticker("#f8f8f5", 0.3, 0.2)), tile: false, logo: "dark" },
  };
  return looks;
}

let logos: Record<"dark" | "light", Texture> | null = null;
export function getLogos() {
  if (!logos) {
    const l = new TextureLoader();
    const t = (p: string) => { const x = l.load(p); x.colorSpace = SRGBColorSpace; x.anisotropy = 4; return x; };
    logos = { dark: t("/textures/logo_dark.png"), light: t("/textures/logo_light.png") };
  }
  return logos;
}
