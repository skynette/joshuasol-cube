"use client";
import { useRef } from "react";
import { FINISHES, type FinishId } from "@/data/products";
import { state } from "@/journey/state";
import { setJourney, useJourneyValue } from "@/journey/useJourneyState";
import s from "./sections.module.css";

const CUBE_FINISHES: FinishId[] = ["classic", "stickerless", "black", "white"];
const STEP = Math.PI / 12;

export function Finishes() {
  const finish = useJourneyValue("finish");
  const shown = finish === "standard" ? "classic" : finish;
  const drag = useRef<{ x: number; y: number } | null>(null);
  const spin = (dx: number, dy: number) => setJourney("spin", [Math.max(-0.9, Math.min(0.9, state.spin[0] + dy)), state.spin[1] + dx]);

  return (
    <section data-section="finishes" id="finishes" className={s.section} style={{ ["--h" as string]: "220vh" }} aria-labelledby="finishes-title">
      <div className={`${s.sticky} ${s.split}`}>
        <div className={s.copy} data-in="0.02,0.14" data-out="0.62,0.8">
          <h2 id="finishes-title" className={s.h2}>Four finishes.</h2>
          <p className={s.p}>Classic stickers, stickerless, all black or all white. Drag the cube to turn it.</p>
          <fieldset className={s.swatches}>
            <legend className="sr-only">Finish</legend>
            {CUBE_FINISHES.map((f) => (
              <label key={f} className={s.swatch}>
                <input type="radio" name="finish" value={f} checked={shown === f} onChange={() => setJourney("finish", f)} />
                <span className={s.dot} style={{ background: FINISHES[f].swatch }} aria-hidden="true" />
                <span className={s.swatchLabel}>{FINISHES[f].label}</span>
              </label>
            ))}
          </fieldset>
        </div>
        <div className={s.stage}>
          <div className={s.anchor} data-anchor="finish-stage" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.still} data-testid="finish-still" src={`/stills/finish-${shown}.webp`} alt={`The cube 3×3, ${FINISHES[shown].label} finish`} width={1000} height={1000} />
          <div className={s.dragSurface} role="slider" tabIndex={0} aria-label="Turn the cube. Drag, or use the arrow keys."
            aria-valuemin={-180} aria-valuemax={180} aria-valuenow={Math.round(((state.spin[1] * 180) / Math.PI) % 360)}
            onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              spin((e.clientX - drag.current.x) * 0.012, e.pointerType === "mouse" ? (e.clientY - drag.current.y) * 0.008 : 0);
              drag.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
            onKeyDown={(e) => {
              const k = { ArrowRight: [STEP, 0], ArrowLeft: [-STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
              if (k) { e.preventDefault(); spin(k[0], k[1]); }
            }} />
        </div>
      </div>
    </section>
  );
}
