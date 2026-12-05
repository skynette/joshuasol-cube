"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group, Material, Mesh, MeshStandardMaterial, Object3D } from "three";
import { poseAt } from "@/journey/tracks";
import { state } from "@/journey/state";

const noAnchor = () => [0, 0, 0] as [number, number, number];

/** The white box and plinth from the hero. It opens, then sinks and fades once the cube is out. */
export function Box() {
  const { scene } = useGLTF("/models/hero.glb", false, true);
  const root = useRef<Group>(null);
  const { obj, lid, lidY, mats } = useMemo(() => {
    const obj = scene.clone(true);
    const mats: Material[] = [];
    obj.traverse((o: Object3D) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) {
        const mat = (mesh.material as MeshStandardMaterial).clone();
        if (mat.map) { mat.transparent = true; mat.depthWrite = false; mat.alphaTest = 0.02; mesh.renderOrder = 1; } // logo decals
        mesh.material = mat;
        mats.push(mat);
      }
    });
    const lid = obj.getObjectByName("lid")!;
    return { obj, lid, lidY: lid.position.y, mats };
  }, [scene]);

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    if (state.g > 1.2) { r.visible = false; return; }
    const pose = poseAt(state.g, state.layout, noAnchor);
    const o = pose.boxOpacity;
    r.visible = o > 0.002;
    r.position.y = -(1 - o) * 4.5;
    lid.position.y = lidY + pose.lid * 4.2;
    lid.rotation.x = -pose.lid * 0.32;
    for (const m of mats) { m.transparent = o < 0.999 || !!(m as MeshStandardMaterial).map; m.opacity = o; }
  });

  return <group ref={root}><primitive object={obj} /></group>;
}

useGLTF.preload("/models/hero.glb", false, true);
