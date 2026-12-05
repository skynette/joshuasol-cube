"use client";
import Link from "next/link";
import type { RefObject } from "react";
import type { Line } from "@/bag/bag";
import { getProduct } from "@/data/products";
import { formatCents } from "@/lib/money";
import type { Contact } from "../schema";
import type { DeliveryOption } from "../delivery";
import { DELIVERY } from "../delivery";
import { lineLabel } from "../lines";
import s from "../checkout.module.css";

export type Order = { number: string; lines: Line[]; subtotal: number; delivery: number; total: number; option: DeliveryOption; contact: Contact };

export function Confirmation({ order, headingRef }: { order: Order; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const hero = order.lines[0];
  const img = hero.productId === "c3" ? `/stills/finish-${hero.finish}.webp` : getProduct(hero.productId)!.thumb;
  return (
    <section className={s.done}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt="" width={420} height={420} className={s.doneImg} />
      <div>
        <p className={s.kicker}>Order <span data-testid="order-number">{order.number}</span></p>
        <h1 ref={headingRef} tabIndex={-1}>It&apos;s on its way. Well, it would be.</h1>
        <p className={s.lede}>This is a demo store, so nothing ships and nothing was charged. Here&apos;s what {order.contact.fullName?.split(" ")[0] || "you"} would be getting.</p>
        <div data-testid="order-summary" className={s.receipt}>
          <ul>
            {order.lines.map((l) => {
              const x = lineLabel(l);
              return <li key={`${l.productId}:${l.finish}`}><span>{x.name}{x.finish ? ` · ${x.finish}` : ""}{l.qty > 1 ? ` × ${l.qty}` : ""}</span><span>{formatCents(x.price)}</span></li>;
            })}
          </ul>
          <dl>
            <div><dt>{DELIVERY[order.option].label} delivery</dt><dd>{order.delivery === 0 ? "Free" : formatCents(order.delivery)}</dd></div>
            <div className={s.total}><dt>Total</dt><dd>{formatCents(order.total)}</dd></div>
          </dl>
        </div>
        <Link href="/" className={s.primary}>Back to the store</Link>
      </div>
    </section>
  );
}
