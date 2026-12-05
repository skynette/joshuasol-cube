"use client";
import type { RefObject } from "react";
import { DELIVERY, deliveryCents, type DeliveryOption } from "../delivery";
import { formatCents } from "@/lib/money";
import { Recap } from "./Recap";
import s from "../checkout.module.css";

type Props = { contact: Record<string, string>; subtotal: number; value: DeliveryOption; onChange: (d: DeliveryOption) => void; onEdit: () => void; onDone: () => void; headingRef: RefObject<HTMLHeadingElement | null> };

export function DeliveryStep({ contact, subtotal, value, onChange, onEdit, onDone, headingRef }: Props) {
  return (
    <form className={s.form} noValidate
      onSubmit={(e) => { e.preventDefault(); onDone(); }}
      onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLInputElement).type === "radio") { e.preventDefault(); e.currentTarget.requestSubmit(); } }}>
      <h1 ref={headingRef} tabIndex={-1}>How fast?</h1>
      <Recap contact={contact} onEdit={onEdit} />
      <fieldset className={s.options}>
        <legend className="sr-only">Delivery speed</legend>
        {(Object.keys(DELIVERY) as DeliveryOption[]).map((k) => {
          const cost = deliveryCents(k, subtotal);
          return (
            <label key={k} className={`${s.option} ${value === k ? s.chosen : ""}`}>
              <input type="radio" name="delivery" value={k} checked={value === k} onChange={() => onChange(k)} />
              <span className={s.optText}><strong>{DELIVERY[k].label}</strong><span>{DELIVERY[k].detail}</span></span>
              <span className={s.optPrice}>{cost === 0 ? "Free" : formatCents(cost)}</span>
            </label>
          );
        })}
      </fieldset>
      <button type="submit" className={s.primary}>Continue to payment</button>
    </form>
  );
}
