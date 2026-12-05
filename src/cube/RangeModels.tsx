"use client";
import { Suspense, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group } from "three";
import { PRODUCTS, type ProductId } from "@/data/products";
import { resolveAnchor, tryAnchor, CUBE_SIZE } from "@/journey/anchors";
import type { Resolved } from "@/journey/tracks";
import { state } from "@/journey/state";
import { damp, rangeWeight, buyWeight } from "@/journey/weights";

const MODEL_SIZE = 2; // range GLBs are normalised to a 2-unit box in blender/export_assets.py
const FILL = 0.8;
const RANGE = PRODUCTS.filter((p) => p.id !== "c3");
const fitOf = (r: Resolved) => (r.length === 4 ? r[3] : 1);

function RangeModel({ id, index }: { id: ProductId; index: number }) {
  const { scene } = useGLTF(`/models/${id}.glb`, false, true);
  const obj = useMemo(() => scene.clone(true), [scene]);
  const camera = useThree((s) => s.camera);
  const ref = useRef<Group>(null);
  const w = useRef({ sel: 0, pick: 0, dim: 0, focus: null as Resolved | null });

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const f = clock.elapsedTime;
    const W = w.current;
    W.sel = damp(W.sel, state.selected === id ? 1 : 0, 7, dt);
    W.pick = damp(W.pick, state.buyPick === id ? 1 : 0, 7, dt);
    W.dim = damp(W.dim, state.selected && state.selected !== id ? 1 : 0, 9, dt); // another puzzle is in focus
    const r = rangeWeight(state.g) * (1 - W.dim), b = buyWeight(state.g) * W.pick;
    const presence = Math.max(r, b);
    g.visible = presence > 0.01;
    if (!g.visible) return;

    let at = resolveAnchor(b > r ? "buy-stage" : `slot-${id}`, camera, f);
    const focus = tryAnchor("range-focus", camera, f);
    if (focus) W.focus = focus;
    if (W.sel > 0.001 && W.focus && b <= r) {
      const t = W.sel, F = W.focus;
      at = [at[0] + (F[0] - at[0]) * t, at[1] + (F[1] - at[1]) * t, 0, fitOf(at) + (fitOf(F) - fitOf(at)) * t];
    }
    const k = fitOf(at) * (CUBE_SIZE / MODEL_SIZE) * FILL * (0.55 + 0.45 * presence);
    g.position.set(at[0], at[1] - (1 - presence) * 0.6 * fitOf(at), 0);
    g.scale.setScalar(k);
    g.rotation.set(0.38, -0.7 + f * 0.25 + index * 0.6 + W.sel * 1.2, 0);
  });

  return <group ref={ref} visible={false}><primitive object={obj} /></group>;
}

/** Mounts (and so downloads) the range only once the visitor is getting close to it. */
export function RangeModels() {
  const [near, setNear] = useState(false);
  useFrame(() => { if (!near && state.g > 2.3) setNear(true); });
  if (!near) return null;
  return (
    <>
      {RANGE.map((p, i) => (
        <Suspense key={p.id} fallback={null}><RangeModel id={p.id} index={i} /></Suspense>
      ))}
    </>
  );
}
