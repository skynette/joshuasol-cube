import { DESK } from "@/journey/camera";
import s from "./sections.module.css";

export function Desk() {
  return (
    <section data-section="desk" id="desk" className={s.section} style={{ ["--h" as string]: "200vh" }} aria-labelledby="desk-title">
      <div className={`${s.sticky} ${s.deskWrap}`}>
        <div className={s.deskFrame} style={{ aspectRatio: String(DESK.aspect) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.deskLive} src="/stills/desk-empty.webp" alt="" loading="lazy" width={1920} height={1200} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.deskStill} src="/stills/desk-full.webp" alt="The cube on an oak desk next to a mug, a notebook and a plant" loading="lazy" width={1920} height={1200} />
          <div className={s.deskSpot} style={{ left: `${DESK.x * 100}%`, top: `${DESK.y * 100}%`, height: `${DESK.size * 92}%` }}>
            <div className={s.anchor} data-anchor="desk-spot" style={{ inset: 0, width: "auto" }} />
            <div className={s.deskShadow} />
          </div>
        </div>
        <div className={s.deskCopy} data-in="0.35,0.85" data-out="0.65,0.85">
          <h2 id="desk-title" className={s.h2}>Made for your desk.</h2>
          <p className={s.p}>It looks good next to your coffee, and it&apos;s better in your hands than your phone is.</p>
        </div>
      </div>
    </section>
  );
}
