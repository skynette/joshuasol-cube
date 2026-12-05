"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useBag } from "./BagProvider";
import { countItems, lineKey, subtotalCents, MAX_QTY } from "./bag";
import { getProduct, FINISHES } from "@/data/products";
import { formatCents } from "@/lib/money";
import s from "./bag.module.css";

export function BagButton() {
  const { lines, setOpen, ready } = useBag();
  const n = countItems(lines);
  return (
    <button type="button" className={s.bagButton} onClick={() => setOpen(true)} aria-haspopup="dialog">
      Bag <span className={s.count} data-testid="bag-count" aria-label={`${n} items`}>{ready ? n : 0}</span>
    </button>
  );
}

export function BagDrawer() {
  const { lines, dispatch, open, setOpen } = useBag();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const sub = subtotalCents(lines);
  return (
    <dialog ref={ref} data-lenis-prevent className={s.drawer} aria-labelledby="bag-title" onClose={() => setOpen(false)}
      onClick={(e) => { if (e.target === ref.current) setOpen(false); }}>
      <div className={s.inner}>
        <header className={s.head}>
          <h2 id="bag-title">Your bag</h2>
          <button type="button" className={s.close} onClick={() => setOpen(false)} aria-label="Close bag">Close</button>
        </header>
        {lines.length === 0 ? (
          <p className={s.empty}>Nothing in here yet. Pick a cube and it lands here.</p>
        ) : (
          <ul className={s.lines}>
            {lines.map((l) => {
              const p = getProduct(l.productId)!;
              const k = lineKey(l);
              const label = `${p.name}${l.finish === "standard" ? "" : `, ${FINISHES[l.finish].label}`}`;
              return (
                <li key={k} className={s.line}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.productId === "c3" ? `/stills/finish-${l.finish}.webp` : p.thumb} alt="" width={72} height={72} />
                  <div className={s.meta}>
                    <p className={s.name}>{p.name}</p>
                    {l.finish !== "standard" && <p className={s.finish}>{FINISHES[l.finish].label}</p>}
                    <div className={s.qty}>
                      <button type="button" aria-label={`One fewer ${label}`} disabled={l.qty <= 1}
                        onClick={() => dispatch({ type: "setQty", key: k, qty: l.qty - 1 })}>−</button>
                      <span aria-live="polite" aria-label={`Quantity ${l.qty}`}>{l.qty}</span>
                      <button type="button" aria-label={`One more ${label}`} disabled={l.qty >= MAX_QTY}
                        onClick={() => dispatch({ type: "setQty", key: k, qty: l.qty + 1 })}>+</button>
                    </div>
                  </div>
                  <div className={s.right}>
                    <p>{formatCents(p.priceCents * l.qty)}</p>
                    <button type="button" className={s.remove} aria-label={`Remove ${label}`} onClick={() => dispatch({ type: "remove", key: k })}>Remove</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <footer className={s.foot}>
          <p className={s.sub}><span>Subtotal</span><span data-testid="bag-subtotal">{formatCents(sub)}</span></p>
          <p className={s.note}>Delivery is worked out at checkout. Orders aren&apos;t open yet, so nothing is charged.</p>
          {lines.length > 0 && <Link href="/checkout" className={s.checkout} onClick={() => setOpen(false)}>Check out</Link>}
        </footer>
      </div>
    </dialog>
  );
}
