"use client";
import dynamic from "next/dynamic";
import { Component, useLayoutEffect, useState, type ReactNode } from "react";
import { useCan3D } from "./useCan3D";
import { useJourney } from "./useJourney";
import { state } from "./state";

const Stage = dynamic(() => import("./Stage"), { ssr: false });

/** Any 3D failure (a model that won't load, a renderer that won't start) drops the page to stills, never to an error page. */
class StageBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.warn("3D scene failed, showing stills instead", error); this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Decides between the live 3D journey and the still fallback, and runs the scroll loop. */
export function Journey() {
  const canDraw = useCan3D();
  const [failed, setFailed] = useState(false);
  const can3d = canDraw === null ? null : canDraw && !failed;
  // layout effect: the tall live-mode sections must exist before useJourney measures them
  useLayoutEffect(() => {
    if (can3d === null) return;
    state.reduced = !can3d;
    document.documentElement.dataset.mode = can3d ? "live" : "still";
  }, [can3d]);
  useJourney(can3d === true);
  return can3d ? <StageBoundary onFail={() => setFailed(true)}><Stage /></StageBoundary> : null;
}
