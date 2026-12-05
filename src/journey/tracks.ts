// The hero cube's whole journey as keyframes over g = section index + progress inside it.
// poseAt is pure, so the cube at any scroll position is the same however you got there.
import { p2io } from "@/cube/moves";

export const SECTIONS = ["hero", "pieces", "solve", "range", "finishes", "desk", "buy"] as const;
export type SectionId = (typeof SECTIONS)[number];
export type Layout = "landscape" | "portrait";
export type Vec3 = [number, number, number];
export type Target = Vec3 | { anchor: string };
/** An anchor resolves to a world position plus, optionally, a fit factor: the anchor box's height over the cube's. */
export type Resolved = Vec3 | [number, number, number, number];

export type Pose = { pos: Vec3; scale: number; rot: Vec3; explode: number; solve: number; lid: number; boxOpacity: number };
export type Key = { g: number; at: Target; scale: number; rot: Vec3; explode?: number; solve?: number; lid?: number; boxOpacity?: number };

const G_MAX = SECTIONS.length;
const IN_BOX: Vec3 = [0, -0.62, 0]; // cube centre inside the open box on the plinth (hero.glb)
const SQUARE: Vec3 = [0, 0, 0]; // inside the box the cube sits square: any turn pokes a corner through a wall
const VIEW: Vec3 = [0.42, -0.62, 0]; // the classic three-quarter view
const TURN = (x: number, y: number, z = 0): Vec3 => [VIEW[0] + x, VIEW[1] + y, VIEW[2] + z];
// on the desk the photo looks down at ~26°, so the live cube tips its top toward the camera to match
const DESK_ROT: Vec3 = [0.62, 2 * Math.PI - 0.5, 0];

const landscape: Key[] = [
  // hero: lid lifts, the cube rises out, the box sinks away
  { g: 0, at: IN_BOX, scale: 1, rot: SQUARE, explode: 0, solve: 0, lid: 0, boxOpacity: 1 },
  { g: 0.3, at: IN_BOX, scale: 1, rot: SQUARE, lid: 1 },
  { g: 0.7, at: [0, 1.0, 0], scale: 1, rot: TURN(0.1, 0.5), boxOpacity: 0.35 },
  { g: 1, at: [1.9, 0, 0], scale: 1, rot: TURN(0, 1.2), boxOpacity: 0 },
  // pieces: apart and back
  { g: 1.15, at: [1.9, 0, 0], scale: 1, rot: TURN(0, 1.4), explode: 0 },
  { g: 1.45, at: [1.9, 0, 0], scale: 0.82, rot: TURN(0.2, 2.0), explode: 1 },
  { g: 1.6, at: [1.9, 0, 0], scale: 0.82, rot: TURN(0.2, 2.3), explode: 1 },
  { g: 1.9, at: [1.9, 0, 0], scale: 1, rot: TURN(0, 2.9), explode: 0 },
  // solve: across to the left, scramble then solve
  { g: 2.05, at: [-1.9, 0, 0], scale: 1, rot: TURN(0, 2 * Math.PI), solve: 0 },
  { g: 2.66, at: [-1.9, 0, 0], scale: 1, rot: TURN(0, 2 * Math.PI + 0.45), solve: 1 },
  { g: 2.95, at: [-1.9, 0, 0], scale: 1, rot: TURN(0, 2 * Math.PI + 0.6) },
  // range: shrink into its slot in the lineup
  { g: 3.28, at: { anchor: "slot-c3" }, scale: 0.82, rot: TURN(0, 2 * Math.PI) },
  { g: 3.9, at: { anchor: "slot-c3" }, scale: 0.82, rot: TURN(0, 2 * Math.PI) },
  // finishes: back up to full size
  { g: 4.25, at: { anchor: "finish-stage" }, scale: 1, rot: TURN(0, 2 * Math.PI) },
  { g: 4.85, at: { anchor: "finish-stage" }, scale: 1, rot: TURN(0, 2 * Math.PI + 0.4) },
  // desk: onto the oak
  { g: 5.25, at: { anchor: "desk-spot" }, scale: 1, rot: DESK_ROT },
  { g: 5.85, at: { anchor: "desk-spot" }, scale: 1, rot: DESK_ROT },
  // buy: rests beside the picker
  { g: 6.15, at: { anchor: "buy-stage" }, scale: 1, rot: TURN(0, 2 * Math.PI) },
  { g: 7, at: { anchor: "buy-stage" }, scale: 1, rot: TURN(0, 2 * Math.PI + 0.5) },
];

// Portrait: copy sits under the cube. In pieces and solve the cube fills an anchor laid out in the space
// above the copy, so it fits any phone height; the hero keeps fixed spots, a little smaller.
const portrait: Key[] = landscape.map((k) => {
  if (!Array.isArray(k.at)) return k;
  if (k.g >= 1 && k.g < 3.1) return { ...k, at: { anchor: k.g < 2 ? "pieces-top" : "solve-top" } };
  const [, y, z] = k.at;
  return { ...k, at: [0, y, z], scale: k.scale * 0.85 };
});

export const TRACKS: Record<Layout, Key[]> = { landscape, portrait };

type Resolve = (anchor: string) => Resolved;
const FIELDS = ["explode", "solve", "lid", "boxOpacity"] as const;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const at = (t: Target, resolve: Resolve): Resolved => (Array.isArray(t) ? t : resolve(t.anchor));
const fit = (r: Resolved) => (r.length === 4 ? r[3] : 1);

// Each key's optional fields carry forward from the previous key.
const filled = new Map<Key[], Required<Key>[]>();
function fill(keys: Key[]): Required<Key>[] {
  let out = filled.get(keys);
  if (out) return out;
  const last = { explode: 0, solve: 0, lid: 0, boxOpacity: 1 };
  out = keys.map((k) => {
    for (const f of FIELDS) if (k[f] !== undefined) last[f] = k[f]!;
    return { ...k, ...last };
  });
  filled.set(keys, out);
  return out;
}

export function poseAt(g: number, layout: Layout, resolve: Resolve): Pose {
  const keys = fill(TRACKS[layout]);
  const x = Math.min(G_MAX, Math.max(0, g));
  let i = keys.findIndex((k) => k.g > x);
  if (i === -1) i = keys.length - 1;
  const b = keys[i], a = keys[Math.max(0, i - 1)];
  const span = b.g - a.g;
  const t = span > 0 ? p2io(Math.min(1, Math.max(0, (x - a.g) / span))) : 1;
  const pa = at(a.at, resolve), pb = at(b.at, resolve);
  const pose: Pose = {
    pos: [lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t), lerp(pa[2], pb[2], t)],
    scale: lerp(a.scale * fit(pa), b.scale * fit(pb), t),
    rot: [lerp(a.rot[0], b.rot[0], t), lerp(a.rot[1], b.rot[1], t), lerp(a.rot[2], b.rot[2], t)],
    explode: 0, solve: 0, lid: 0, boxOpacity: 0,
  };
  for (const f of FIELDS) pose[f] = lerp(a[f], b[f], t);
  return pose;
}
