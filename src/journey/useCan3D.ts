"use client";
import { useSyncExternalStore } from "react";

function webgl2(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

let cached: boolean | null = null;
const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function snapshot(): boolean {
  if (cached === null) cached = webgl2();
  return cached && !query().matches;
}
function subscribe(cb: () => void) {
  const q = query();
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
}

/** false on the server and first paint; then true only with WebGL2 and no reduced-motion preference. */
export function useCan3D(): boolean | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
