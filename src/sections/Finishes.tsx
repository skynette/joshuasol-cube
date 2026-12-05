import s from "./sections.module.css";

export function Finishes() {
  return (
    <section data-section="finishes" id="finishes" className={s.section} style={{ ["--h" as string]: "220vh" }} aria-labelledby="finishes-title">
      <div className={`${s.sticky} ${s.split}`}>
        <div className={s.copy} data-in="0.1,0.25" data-out="0.62,0.8">
          <h2 id="finishes-title" className={s.h2}>Four finishes.</h2>
          <p className={s.p}>Classic stickers, stickerless, all black or all white. Drag the cube to turn it.</p>
        </div>
        <div className={s.stage}>
          <div className={s.anchor} data-anchor="finish-stage" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.still} src="/stills/finish-classic.webp" alt="The cube 3×3 in the classic finish" loading="lazy" width={1000} height={1000} />
        </div>
      </div>
    </section>
  );
}
