import s from "./sections.module.css";

export function Solve() {
  return (
    <section data-section="solve" id="solve" className={s.section} style={{ ["--h" as string]: "320vh" }} aria-labelledby="solve-title">
      <div className={`${s.sticky} ${s.split} ${s.flip} ${s.lift}`}>
        <div className={s.upper} aria-hidden="true"><div className={s.anchor} data-anchor="solve-top" /></div>
        <div className={s.copy} data-in="0.35,0.85" data-out="0.72,0.88">
          <h2 id="solve-title" className={s.h2}>Twenty moves or fewer.</h2>
          <p className={s.p}>Every scramble of a 3×3 can be solved in twenty moves or fewer. Keep scrolling and watch this one go.</p>
          <p className={s.counter} aria-live="off"><span data-testid="move-count">0</span><span className={s.of}>/20 moves</span></p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.still} src="/stills/still-solve.webp" alt="The cube halfway through a solve" loading="lazy" width={1200} height={1200} />
      </div>
    </section>
  );
}
