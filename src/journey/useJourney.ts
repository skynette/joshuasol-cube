"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { state } from "./state";
import { gFromScroll, entryFrom, scrollForG, measure, type Bounds } from "./scroll";
import { poseAt, SECTIONS } from "./tracks";
import { movesDone } from "@/cube/moves";

declare global { interface Window { __journey?: typeof state } }

const ramp = (a: number, b: number, x: number) => (b === a ? (x >= b ? 1 : 0) : Math.min(1, Math.max(0, (x - a) / (b - a))));
const pair = (s: string | undefined): [number, number] | null => (s ? (s.split(",").map(Number) as [number, number]) : null);

/** Smooth scroll + the one loop that turns scroll into g, layout, copy reveals and the move counter. */
export function useJourney(enabled: boolean) {
  useEffect(() => {
    window.__journey = state;
    const sections = SECTIONS.map((id) => document.querySelector<HTMLElement>(`[data-section="${id}"]`)).filter(Boolean) as HTMLElement[];
    let bounds: Bounds = measure(sections);
    const reveals = [...document.querySelectorAll<HTMLElement>("[data-in],[data-out]")].map((el) => ({
      el, i: SECTIONS.indexOf(el.closest<HTMLElement>("[data-section]")?.dataset.section as (typeof SECTIONS)[number]),
      inn: pair(el.dataset.in), out: pair(el.dataset.out),
    }));
    const counter = document.querySelector<HTMLElement>("[data-testid=move-count]");
    const setLayout = () => { state.layout = window.innerHeight > window.innerWidth ? "portrait" : "landscape"; };
    setLayout();

    const lenis = enabled ? new Lenis({ anchors: true, lerp: 0.12 }) : null;
    // the browser jumped to #hash before the live sections grew tall; jump again now they have
    const target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (enabled && target) {
      const top = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top);
      lenis?.scrollTo(top, { immediate: true, force: true });
      bounds = measure(sections);
    }
    // keep the visitor's place (g), not their pixel offset: sections are sized in vh, so a rotation or
    // resize changes what a pixel means. Lenis is told too, or it animates back to the old position.
    const jumpTo = (y: number) => { window.scrollTo(0, y); lenis?.scrollTo(y, { immediate: true, force: true }); };
    let vw = window.innerWidth, vh = window.innerHeight;
    const remeasure = () => {
      const keep = state.g;
      setLayout();
      bounds = measure(sections);
      if (enabled && (window.innerWidth !== vw || window.innerHeight !== vh)) {
        // vh-sized sections can settle a frame after the resize event, so re-apply for a few frames
        if (pending === null) pending = { g: keep, frames: 4 };
        jumpTo(scrollForG(pending.g, bounds));
      }
      vw = window.innerWidth; vh = window.innerHeight;
    };
    let pending: { g: number; frames: number } | null = null;
    // reload: the browser restores a pixel offset measured on the short still-mode page, so restore g instead
    const G_KEY = "joshuasol.g";
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const saved = Number(sessionStorage.getItem(G_KEY));
    if (enabled && !target && nav && (nav.type === "reload" || nav.type === "back_forward") && saved > 0) {
      bounds = measure(sections);
      jumpTo(scrollForG(saved, bounds));
    }
    const saveG = () => { try { sessionStorage.setItem(G_KEY, String(state.g)); } catch { /* storage off */ } };
    if (enabled) { history.scrollRestoration = "manual"; window.addEventListener("pagehide", saveG); }
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    window.addEventListener("resize", remeasure);

    let lastCount = -1;
    const tick = (time: number) => {
      lenis?.raf(time * 1000);
      const y = lenis ? lenis.scroll : window.scrollY;
      // mid-resize the bounds are stale: hold g until remeasure has kept the visitor's place
      if (window.innerWidth !== vw || window.innerHeight !== vh) return;
      if (pending) {
        bounds = measure(sections);
        jumpTo(scrollForG(pending.g, bounds));
        state.g = pending.g;
        if (--pending.frames <= 0) pending = null;
        return;
      }
      state.g = gFromScroll(y, bounds);
      if (!enabled) return;
      for (const r of reveals) {
        // in: over the section's entry, so it arrives with its section instead of after it; out: over its own progress
        const local = Math.min(1, Math.max(0, state.g - r.i));
        const a = r.inn && bounds[r.i] ? ramp(r.inn[0], r.inn[1], entryFrom(y, window.innerHeight, bounds[r.i].start)) : 1;
        const b = r.out ? ramp(r.out[0], r.out[1], local) : 0;
        r.el.style.opacity = String(a * (1 - b));
        r.el.style.transform = `translate3d(0, ${(1 - a) * 28 - b * 28}px, 0)`;
      }
      if (counter) {
        const n = movesDone(poseAt(state.g, state.layout, () => [0, 0, 0]).solve);
        if (n !== lastCount) { counter.textContent = String(n); lastCount = n; }
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("pagehide", saveG);
      if (enabled) history.scrollRestoration = "auto";
      // leaving live mode (reduced motion switched on, or the 3D scene failed): never leave copy faded out
      for (const r of reveals) { r.el.style.opacity = ""; r.el.style.transform = ""; }
      lenis?.destroy();
    };
  }, [enabled]);
}
