"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { state } from "./state";
import { gFromScroll, measure, type Bounds } from "./scroll";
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
    const remeasure = () => { setLayout(); bounds = measure(sections); };
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    window.addEventListener("resize", remeasure);

    let lastCount = -1;
    const tick = (time: number) => {
      lenis?.raf(time * 1000);
      const y = lenis ? lenis.scroll : window.scrollY;
      state.g = gFromScroll(y, bounds);
      if (!enabled) return;
      for (const r of reveals) {
        const local = Math.min(1, Math.max(0, state.g - r.i));
        const a = r.inn ? ramp(r.inn[0], r.inn[1], local) : 1;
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
      lenis?.destroy();
    };
  }, [enabled]);
}
