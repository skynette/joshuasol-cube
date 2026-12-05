// g = section index + progress, where each section runs from its top reaching the viewport top
// to the next section's top reaching it. Contiguous sections make g continuous.
export type Bounds = { start: number; end: number }[];

export function gFromScroll(y: number, bounds: Bounds): number {
  if (bounds.length === 0) return 0;
  if (y <= bounds[0].start) return 0;
  for (let i = 0; i < bounds.length; i++) {
    const { start, end } = bounds[i];
    if (y < end) return i + Math.max(0, (y - start) / (end - start));
  }
  return bounds.length;
}

export function measure(sections: HTMLElement[]): Bounds {
  const top = window.scrollY;
  return sections.map((el) => {
    const r = el.getBoundingClientRect();
    return { start: r.top + top, end: r.bottom + top };
  });
}
