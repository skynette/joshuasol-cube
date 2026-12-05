// 3×3 move maths for the hero cube. Ported from ../blender-ad/blender/scene.py, converted from
// Blender's Z-up axes to three.js Y-up (Blender (x, y, z) → three (x, z, -y)), so F faces the camera.
import { Matrix4, Vector3 } from "three";

export const SP = 1.018; // cubie spacing
export type Face = "U" | "D" | "F" | "B" | "R" | "L";
export type Move = { face: Face; turns: 1 | -1 | 2 };

export const FACE_N: Record<Face, Vector3> = {
  U: new Vector3(0, 1, 0),
  D: new Vector3(0, -1, 0),
  F: new Vector3(0, 0, 1),
  B: new Vector3(0, 0, -1),
  R: new Vector3(1, 0, 0),
  L: new Vector3(-1, 0, 0),
};

export const HOMES: Vector3[] = [];
for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) {
  if (i || j || k) HOMES.push(new Vector3(i, j, k).multiplyScalar(SP));
}

export function parse(s: string): Move[] {
  return s.trim().split(/\s+/).map((tok) => {
    const rest = tok.slice(1);
    return { face: tok[0] as Face, turns: rest === "2" ? 2 : rest === "'" ? -1 : 1 };
  });
}

export function invert(ms: Move[]): Move[] {
  return [...ms].reverse().map(({ face, turns }) => ({ face, turns: turns === 2 ? 2 : (-turns as 1 | -1) }));
}

export const SCRAMBLE = parse("R2 D' F L2 U B' R D2 L' F2 U' R' B D L2 F' D2 B2 R D'");
export const SOLVE = invert(SCRAMBLE);

// Section timing: [0, 0.4] scramble, [0.4, 0.5] hold, [0.5, 1] solve.
const SCR_END = 0.4, SOLVE_START = 0.5;
const SCR_SLOT = SCR_END / SCRAMBLE.length;
const SOLVE_SLOT = (1 - SOLVE_START) / SOLVE.length;

export const p2io = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const R = new Matrix4();
function applyMove(mats: Matrix4[], move: Move, p: number) {
  const n = FACE_N[move.face];
  R.makeRotationAxis(n, -move.turns * (Math.PI / 2) * p);
  const t = new Vector3();
  for (const m of mats) {
    t.setFromMatrixPosition(m);
    if (t.dot(n) > 0.5 * SP) m.premultiply(R);
  }
}

function snap(mats: Matrix4[]) {
  // remove float drift once a move completes: rotation entries are exactly -1/0/1, positions sit on the grid
  for (const m of mats) {
    const e = m.elements;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] = Math.round(e[i]);
    for (const i of [12, 13, 14]) e[i] = Math.round(e[i] / SP) * SP;
  }
}

function playSequence(mats: Matrix4[], seq: Move[], local: number, slot: number) {
  for (let i = 0; i < seq.length; i++) {
    const p = clamp01((local - i * slot) / slot);
    if (p <= 0) break;
    applyMove(mats, seq[i], p >= 1 ? 1 : p2io(p));
    if (p >= 1) snap(mats);
  }
}

/** World-local matrices for the 26 cubies at solve-section progress s ∈ [0, 1]. Pure. */
export function cubieMatrices(s: number): Matrix4[] {
  const mats = HOMES.map((h) => new Matrix4().makeTranslation(h.x, h.y, h.z));
  const x = clamp01(s);
  if (x <= 0) return mats;
  if (x < SOLVE_START) {
    playSequence(mats, SCRAMBLE, Math.min(x, SCR_END), SCR_SLOT);
    return mats;
  }
  playSequence(mats, SCRAMBLE, SCR_END, SCR_SLOT);
  playSequence(mats, SOLVE, x - SOLVE_START, SOLVE_SLOT);
  return mats;
}

/** Completed solve moves, 0–20. */
export function movesDone(s: number): number {
  if (s < SOLVE_START) return 0;
  return Math.min(SOLVE.length, Math.floor((clamp01(s) - SOLVE_START) / SOLVE_SLOT + 1e-9));
}

// deterministic per-piece jitter so the exploded cube looks thrown, not gridded
function jitter(index: number): Vector3 {
  let h = (index + 1) * 2654435761;
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296) * 2 - 1;
  return new Vector3(r(), r(), r()).normalize();
}

export function explodeOffset(home: Vector3, amount: number, index: number): Vector3 {
  if (amount === 0) return new Vector3();
  return home.clone().normalize().multiplyScalar(amount * 0.85 * SP).add(jitter(index).multiplyScalar(amount * 0.12));
}

/** Tilt axis per piece for the explode spin (same jitter source). */
export const explodeTilt = jitter;
