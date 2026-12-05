// Small shared helpers for blending the 3D scene between scroll-driven and click-driven states.
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Frame-rate independent approach of current toward target. */
export const damp = (current: number, target: number, lambda: number, dt: number) => current + (target - current) * (1 - Math.exp(-lambda * dt));
/** How present the range lineup is at scroll position g. */
export const rangeWeight = (g: number) => smooth(3.05, 3.28, g) * (1 - smooth(3.92, 4.12, g));
/** 1 anywhere in or next to the range section; clicks in the range only act inside this zone. */
export const rangeZone = (g: number) => smooth(2.9, 3.05, g) * (1 - smooth(3.95, 4.1, g));
/** How present the buy stage is at g. */
export const buyWeight = (g: number) => smooth(5.95, 6.12, g);
