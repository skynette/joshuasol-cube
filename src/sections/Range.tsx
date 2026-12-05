import { PRODUCTS } from "@/data/products";
import { formatCents } from "@/lib/money";
import s from "./sections.module.css";

export function Range() {
  return (
    <section data-section="range" id="range" className={s.section} style={{ ["--h" as string]: "220vh" }} aria-labelledby="range-title">
      <div className={`${s.sticky} ${s.rangeWrap}`}>
        <header className={s.rangeHead} data-in="0.0,0.12">
          <h2 id="range-title" className={s.h2}>The whole range.</h2>
          <p className={s.p}>Eight puzzles, one plastic, one feel.</p>
        </header>
        <ul className={s.grid}>
          {PRODUCTS.map((p) => (
            <li key={p.id} className={s.card}>
              <div className={s.slot}>
                <div className={s.anchor} data-anchor={`slot-${p.id}`} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.thumb} src={p.thumb} alt="" loading="lazy" width={600} height={600} />
              </div>
              <p className={s.cardName}>{p.name}</p>
              <p className={s.cardPrice}>{formatCents(p.priceCents)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
