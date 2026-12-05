"use client";
import type { RefObject } from "react";
import { formatCents } from "@/lib/money";
import { Recap } from "./Recap";
import s from "../checkout.module.css";

// Payments aren't live yet. A locked test card: every field is read-only and pre-filled, so nobody can type a real number in.
const CARD = [
  { id: "card-number", label: "Card number", value: "4242 4242 4242 4242", wide: true },
  { id: "card-expiry", label: "Expiry", value: "12 / 34" },
  { id: "card-cvc", label: "Security code", value: "123" },
];

type Props = { contact: Record<string, string>; total: number; onEdit: () => void; onPlace: () => void; headingRef: RefObject<HTMLHeadingElement | null> };

export function PaymentStep({ contact, total, onEdit, onPlace, headingRef }: Props) {
  return (
    <form className={s.form} noValidate onSubmit={(e) => { e.preventDefault(); onPlace(); }}>
      <h1 ref={headingRef} tabIndex={-1}>Payment</h1>
      <Recap contact={contact} onEdit={onEdit} />
      <div className={s.demoBanner} id="demo-note" role="note">
        <strong>Orders open soon · nothing is charged</strong>
        <span>The card below is a test card and can&apos;t be changed. Card payments aren&apos;t switched on yet.</span>
      </div>
      <div className={`${s.grid} ${s.card}`}>
        {CARD.map((f) => (
          <div key={f.id} className={`${s.field} ${f.wide ? s.wide : ""}`}>
            <label htmlFor={f.id}>{f.label}</label>
            <input id={f.id} value={f.value} readOnly aria-readonly="true" aria-describedby="demo-note" autoComplete="off" inputMode="none" tabIndex={-1} />
          </div>
        ))}
        <div className={`${s.field} ${s.wide}`}>
          <label htmlFor="card-name">Name on card</label>
          <input id="card-name" value={contact.fullName ?? ""} readOnly aria-readonly="true" autoComplete="off" tabIndex={-1} />
        </div>
      </div>
      <button type="submit" className={s.primary}>Place order · {formatCents(total)}</button>
    </form>
  );
}
