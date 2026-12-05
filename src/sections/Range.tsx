"use client";
import { useEffect, useRef } from "react";
import { PRODUCTS, getProduct } from "@/data/products";
import { formatCents } from "@/lib/money";
import { useBag } from "@/bag/BagProvider";
import { setJourney, useJourneyValue } from "@/journey/useJourneyState";
import s from "./sections.module.css";

export function Range() {
  const selected = useJourneyValue("selected");
  const { dispatch, setOpen } = useBag();
  const p = selected ? getProduct(selected) : undefined;
  const panelRef = useRef<HTMLDivElement>(null);
  const lastButton = useRef<HTMLButtonElement | null>(null);

  useEffect(() => { if (p) panelRef.current?.querySelector<HTMLElement>("h3")?.focus(); }, [p]);
  const close = () => { setJourney("selected", null); requestAnimationFrame(() => lastButton.current?.focus()); };

  return (
    <section data-section="range" id="range" className={s.section} style={{ ["--h" as string]: "220vh" }} aria-labelledby="range-title">
      <div className={`${s.sticky} ${s.rangeWrap}`} data-focused={p ? "" : undefined}>
        <header className={s.rangeHead} data-in="0.35,0.85" inert={!!p}>
          <h2 id="range-title" className={s.h2}>The whole range.</h2>
          <p className={s.p}>Eight puzzles, one plastic, one feel. Tap one to look closer.</p>
        </header>
        <ul className={s.grid} aria-label="Puzzles" inert={!!p}>
          {PRODUCTS.map((x) => (
            <li key={x.id} className={s.card}>
              <button type="button" className={s.cardButton} aria-pressed={selected === x.id}
                onClick={(e) => { lastButton.current = e.currentTarget; setJourney("selected", selected === x.id ? null : x.id); }}>
                <span className={s.slot}>
                  <span className={s.anchor} data-anchor={`slot-${x.id}`} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.thumb} src={x.thumb} alt="" loading="lazy" width={600} height={600} />
                </span>
                <span className={s.cardName}>{x.name}</span>
                <span className={s.cardPrice}>{formatCents(x.priceCents)}</span>
              </button>
            </li>
          ))}
        </ul>
        {p && (
          <div className={s.focus} ref={panelRef} role="region" aria-label={p.name}
            onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } }}>
            <div className={s.focusStage}>
              <span className={s.anchor} data-anchor="range-focus" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={s.thumb} src={p.thumb} alt={`The ${p.name}`} width={600} height={600} />
            </div>
            <div className={s.focusPanel}>
              <h3 tabIndex={-1} className={s.h3}>{p.name}</h3>
              <p className={s.price}>{formatCents(p.priceCents)}</p>
              <p className={s.p}>{p.blurb}</p>
              <ul className={s.specs}>
                <li><b>{p.pieces}</b> pieces</li><li><b>{p.sizeMm}</b> mm</li><li><b>{p.weightG}</b> g</li>
              </ul>
              <div className={s.actions}>
                <button type="button" className={s.primary} onClick={() => { dispatch({ type: "add", productId: p.id, finish: p.finishes[0] }); setOpen(true); }}>Add to bag</button>
                <button type="button" className={s.secondary} onClick={close}>Back to the range</button>
              </div>
              {p.id === "c3" && <p className={s.small}>Four finishes. Pick yours below.</p>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
