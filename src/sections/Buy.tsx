"use client";
import { useState } from "react";
import { PRODUCTS, FINISHES, getProduct, type FinishId } from "@/data/products";
import { formatCents } from "@/lib/money";
import { useBag } from "@/bag/BagProvider";
import { setJourney, useJourneyValue } from "@/journey/useJourneyState";
import s from "./sections.module.css";

const CUBE_FINISHES: FinishId[] = ["classic", "stickerless", "black", "white"];

export function Buy() {
  const pick = useJourneyValue("buyPick");
  const finish = useJourneyValue("finish");
  const { dispatch, setOpen } = useBag();
  const [note, setNote] = useState("");
  const p = getProduct(pick)!;
  const f: FinishId = p.id === "c3" ? (finish === "standard" ? "classic" : finish) : "standard";

  return (
    <section data-section="buy" id="buy" className={s.section} style={{ ["--h" as string]: "200vh" }} aria-labelledby="buy-title">
      <div className={`${s.sticky} ${s.split} ${s.buy}`}>
        <div className={s.stage}>
          <div className={s.anchor} data-anchor="buy-stage" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.still} src={p.id === "c3" ? `/stills/finish-${f}.webp` : p.thumb} alt={`${p.name}${f === "standard" ? "" : `, ${FINISHES[f].label}`}`} width={600} height={600} />
        </div>
        <div className={s.copy}>
          <h2 id="buy-title" className={s.h2}>Pick yours.</h2>
          <fieldset className={s.chips}>
            <legend className={s.legend}>Puzzle</legend>
            {PRODUCTS.map((x) => (
              <label key={x.id} className={s.chip}>
                <input type="radio" name="buy-product" value={x.id} checked={pick === x.id} onChange={() => setJourney("buyPick", x.id)} />
                <span>{x.name} <span className={s.chipPrice}>{formatCents(x.priceCents)}</span></span>
              </label>
            ))}
          </fieldset>
          <fieldset className={s.chips} disabled={p.id !== "c3"} aria-describedby="finish-note">
            <legend className={s.legend}>Finish</legend>
            {CUBE_FINISHES.map((x) => (
              <label key={x} className={s.chip}>
                <input type="radio" name="buy-finish" value={x} checked={f === x} onChange={() => setJourney("finish", x)} />
                <span><span className={s.chipDot} style={{ background: FINISHES[x].swatch }} aria-hidden="true" />{FINISHES[x].label}</span>
              </label>
            ))}
            <p id="finish-note" className={s.small}>{p.id === "c3" ? "Finishes are for the 3×3." : `The ${p.name} comes in one finish.`}</p>
          </fieldset>
          <div className={s.actions}>
            <button type="button" className={s.primary} onClick={() => {
              dispatch({ type: "add", productId: p.id, finish: f });
              setNote(`Added ${p.name}${f === "standard" ? "" : `, ${FINISHES[f].label}`} to your bag.`);
              setOpen(true);
            }}>Add to bag · {formatCents(p.priceCents)}</button>
          </div>
          <p className={s.small}>Free standard delivery from $50. Orders aren&apos;t open yet, so nothing is charged.</p>
          <p className="sr-only" role="status">{note}</p>
        </div>
      </div>
    </section>
  );
}
