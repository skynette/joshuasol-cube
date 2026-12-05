"use client";
import { useCallback, useSyncExternalStore } from "react";
import { state, type JourneyState } from "./state";

// The journey state is a plain mutable object read every frame by the 3D scene. UI that also needs to
// re-render on a change (selection, finish, pick) goes through this tiny store.
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };

export function setJourney<K extends keyof JourneyState>(key: K, value: JourneyState[K]) {
  state[key] = value;
  listeners.forEach((l) => l());
}

export function useJourneyValue<K extends keyof JourneyState>(key: K): JourneyState[K] {
  const get = useCallback(() => state[key], [key]);
  return useSyncExternalStore(subscribe, get, get);
}
