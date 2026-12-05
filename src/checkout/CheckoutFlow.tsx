"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBag } from "@/bag/BagProvider";
import { subtotalCents } from "@/bag/bag";
import { lineLabel } from "./lines";
import { formatCents } from "@/lib/money";
import { deliveryCents, type DeliveryOption } from "./delivery";
import { orderNumber } from "./order";
import type { Contact } from "./schema";
import { ContactStep } from "./steps/Contact";
import { DeliveryStep } from "./steps/Delivery";
import { PaymentStep } from "./steps/Payment";
import { Confirmation, type Order } from "./steps/Confirmation";
import s from "./checkout.module.css";

export type Step = "details" | "delivery" | "payment";
type Saved = { step: Step; contact: Record<string, string>; delivery: DeliveryOption; valid: boolean };

const KEY = "joshuasol.checkout.v1";
const STEPS: { id: Step; label: string }[] = [
  { id: "details", label: "Details" },
  { id: "delivery", label: "Delivery" },
  { id: "payment", label: "Payment" },
];
const EMPTY: Saved = { step: "details", contact: {}, delivery: "standard", valid: false };

function readSaved(): Saved {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!v || typeof v !== "object") return EMPTY;
    const step = STEPS.some((x) => x.id === v.step) ? v.step : "details";
    const contact = v.contact && typeof v.contact === "object" ? Object.fromEntries(Object.entries(v.contact).filter(([, x]) => typeof x === "string")) as Record<string, string> : {};
    const delivery: DeliveryOption = v.delivery === "express" ? "express" : "standard";
    const valid = v.valid === true;
    return { step: valid ? step : "details", contact, delivery, valid };
  } catch {
    return EMPTY;
  }
}

export function CheckoutFlow() {
  const { lines, dispatch, ready } = useBag();
  // Read on the client's first render. The output matches the static HTML anyway: nothing but the
  // loading shell renders until the bag has hydrated.
  const [saved, setSaved] = useState<Saved | null>(() => (typeof window === "undefined" ? null : readSaved()));
  const [order, setOrder] = useState<Order | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (!saved) return;
    try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage off: the flow still works for this visit */ }
  }, [saved]);
  useEffect(() => {
    if (!saved) return;
    if (firstRender.current) { firstRender.current = false; return; }
    // the new step replaces the old one in place: start it from the top, then move focus without scrolling again
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [saved?.step, order]); // eslint-disable-line react-hooks/exhaustive-deps

  if (order) return <Confirmation order={order} headingRef={headingRef} />;
  if (!ready || !saved) return <div className={s.loading} aria-busy="true" />;

  if (lines.length === 0) {
    return (
      <section className={s.emptyBag}>
        <h1>Your bag is empty</h1>
        <p>Pick a cube first. They&apos;re all on one page.</p>
        <Link href="/#buy" className={s.primary}>Back to the cubes</Link>
      </section>
    );
  }

  const subtotal = subtotalCents(lines);
  const delivery = deliveryCents(saved.delivery, subtotal);
  const total = subtotal + delivery;
  const go = (step: Step) => setSaved((x) => x && { ...x, step });

  const place = () => {
    const o: Order = { number: orderNumber(), lines, subtotal, delivery, total, option: saved.delivery, contact: saved.contact as Contact };
    setOrder(o);
    dispatch({ type: "clear" });
    try { sessionStorage.removeItem(KEY); } catch { /* nothing to clear */ }
  };

  return (
    <div className={s.layout}>
      <div className={s.main}>
        <ol className={s.steps} aria-label="Checkout steps">
          {STEPS.map((x, i) => (
            <li key={x.id} aria-current={x.id === saved.step ? "step" : undefined} className={x.id === saved.step ? s.current : undefined}>
              <span>{i + 1}</span> {x.label}
            </li>
          ))}
        </ol>

        {saved.step === "details" && (
          <ContactStep headingRef={headingRef} initial={saved.contact}
            onDone={(contact) => setSaved((x) => x && { ...x, contact, valid: true, step: "delivery" })} />
        )}
        {saved.step === "delivery" && (
          <DeliveryStep headingRef={headingRef} contact={saved.contact} subtotal={subtotal} value={saved.delivery}
            onChange={(delivery) => setSaved((x) => x && { ...x, delivery })} onEdit={() => go("details")} onDone={() => go("payment")} />
        )}
        {saved.step === "payment" && (
          <PaymentStep headingRef={headingRef} contact={saved.contact} total={total} onEdit={() => go("details")} onPlace={place} />
        )}
      </div>

      <aside className={s.summary} aria-label="Order summary">
        <h2>Your order</h2>
        <ul>
          {lines.map((l) => {
            const x = lineLabel(l);
            return (
              <li key={`${l.productId}:${l.finish}`}>
                <span>{x.name}{x.finish ? ` · ${x.finish}` : ""}{l.qty > 1 ? ` × ${l.qty}` : ""}</span>
                <span>{formatCents(x.price)}</span>
              </li>
            );
          })}
        </ul>
        <dl>
          <div><dt>Subtotal</dt><dd>{formatCents(subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{delivery === 0 ? "Free" : formatCents(delivery)}</dd></div>
          <div className={s.total}><dt>Total</dt><dd data-testid="order-total">{formatCents(total)}</dd></div>
        </dl>
        <p className={s.demo}>Orders aren&apos;t open yet. No payment is taken.</p>
      </aside>
    </div>
  );
}
