// DOM anchor → world position on the z = 0 plane, plus a fit factor (anchor height / cube height).
import { Vector3, type Camera } from "three";
import type { Resolved } from "./tracks";

export const CUBE_SIZE = 3.04; // 3 × 1.018 spacing minus the gap: the hero 3×3's height in world units
const cache = new Map<string, Resolved>();
let frame = -1 as number;
const v = new Vector3(), dir = new Vector3();

function toPlane(cx: number, cy: number, cam: Camera, w: number, h: number, out: Vector3) {
  v.set((cx / w) * 2 - 1, -(cy / h) * 2 + 1, 0.5).unproject(cam);
  dir.copy(v).sub(cam.position).normalize();
  const t = -cam.position.z / dir.z;
  return out.copy(cam.position).addScaledVector(dir, t);
}

const top = new Vector3(), bottom = new Vector3(), mid = new Vector3();
/** Like resolveAnchor, but null when the element isn't in the page (e.g. the range focus view is closed). */
export function tryAnchor(id: string, cam: Camera, frameNo: number): Resolved | null {
  return document.querySelector(`[data-anchor="${id}"]`) ? resolveAnchor(id, cam, frameNo) : null;
}

export function resolveAnchor(id: string, cam: Camera, frameNo: number): Resolved {
  if (frameNo !== frame) { cache.clear(); frame = frameNo; }
  const hit = cache.get(id);
  if (hit) return hit;
  const el = document.querySelector<HTMLElement>(`[data-anchor="${id}"]`);
  let out: Resolved = [0, 0, 0, 1];
  if (el) {
    const r = el.getBoundingClientRect();
    const w = window.innerWidth, h = window.innerHeight;
    const cx = r.left + r.width / 2;
    toPlane(cx, r.top + r.height / 2, cam, w, h, mid);
    toPlane(cx, r.top, cam, w, h, top);
    toPlane(cx, r.bottom, cam, w, h, bottom);
    out = [mid.x, mid.y, 0, Math.max(0.05, top.distanceTo(bottom) / CUBE_SIZE)];
  }
  cache.set(id, out);
  return out;
}
