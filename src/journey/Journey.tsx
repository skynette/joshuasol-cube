"use client";
import dynamic from "next/dynamic";
import { useLayoutEffect } from "react";
import { useCan3D } from "./useCan3D";
import { useJourney } from "./useJourney";
import { state } from "./state";

const Stage = dynamic(() => import("./Stage"), { ssr: false });

/** Decides between the live 3D journey and the still fallback, and runs the scroll loop. */
export function Journey() {
  const can3d = useCan3D();
  // layout effect: the tall live-mode sections must exist before useJourney measures them
  useLayoutEffect(() => {
    if (can3d === null) return;
    state.reduced = !can3d;
    document.documentElement.dataset.mode = can3d ? "live" : "still";
  }, [can3d]);
  useJourney(can3d === true);
  return can3d ? <Stage /> : null;
}
