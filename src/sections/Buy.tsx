import s from "./sections.module.css";

export function Buy() {
  return (
    <section data-section="buy" id="buy" className={s.section} style={{ ["--h" as string]: "160vh" }} aria-labelledby="buy-title">
      <div className={`${s.sticky} ${s.split}`}>
        <div className={s.stage}>
          <div className={s.anchor} data-anchor="buy-stage" />
        </div>
        <div className={s.copy}>
          <h2 id="buy-title" className={s.h2}>Pick yours.</h2>
          <p className={s.p}>Free standard delivery from $50.</p>
        </div>
      </div>
    </section>
  );
}
