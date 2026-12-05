import s from "./sections.module.css";

export function Pieces() {
  return (
    <section data-section="pieces" id="pieces" className={s.section} style={{ ["--h" as string]: "220vh" }} aria-labelledby="pieces-title">
      <div className={`${s.sticky} ${s.split} ${s.lift}`}>
        <div className={s.upper} aria-hidden="true"><div className={s.anchor} data-anchor="pieces-top" /></div>
        <div className={s.copy} data-in="0.35,0.85" data-out="0.6,0.8">
          <h2 id="pieces-title" className={s.h2}>Twenty‑six pieces. One cube.</h2>
          <p className={s.p}>Each piece is shaped so its neighbours hold it in place. Nothing is glued. Pull it apart and it clicks straight back together.</p>
          <ul className={s.facts}><li><b>26</b> pieces</li><li><b>57</b> mm</li><li><b>84</b> g</li></ul>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.still} src="/stills/still-pieces.webp" alt="The cube taken apart into its 26 pieces" loading="lazy" width={1200} height={1200} />
      </div>
    </section>
  );
}
