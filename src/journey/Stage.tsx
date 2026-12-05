"use client";
import { Suspense, useEffect, useLayoutEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import type { PerspectiveCamera } from "three";
import { HeroCube } from "@/cube/HeroCube";
import { Box } from "@/cube/Box";
import { RangeModels } from "@/cube/RangeModels";
import { cameraFor } from "./camera";
import type { ReactNode } from "react";

function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    const c = cameraFor(size.width / size.height);
    camera.fov = c.fov;
    camera.position.set(...c.position);
    camera.lookAt(...c.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, size]);
  return null;
}

function Ready() {
  // two rendered frames with everything loaded: then the poster can go
  let n = 0;
  useFrame(() => {
    if (++n === 2) document.documentElement.dataset.stage = "ready";
  });
  return null;
}

export default function Stage({ children }: { children?: ReactNode }) {
  useEffect(() => () => { delete document.documentElement.dataset.stage; }, []);
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.5, far: 200, position: [0, 0, 13.5] }}
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 3 }}
      aria-hidden="true"
      data-testid="stage"
    >
      <CameraRig />
      <directionalLight position={[-9, 10, 8]} intensity={1.4} />
      <directionalLight position={[10, 3, 6]} intensity={0.45} />
      <Suspense fallback={null}>
        <Environment files="/env/studio.hdr" environmentIntensity={0.95} />
        <HeroCube />
        <Box />
        <RangeModels />
        {children}
        <Ready />
      </Suspense>
    </Canvas>
  );
}
