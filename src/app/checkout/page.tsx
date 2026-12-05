import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutFlow } from "@/checkout/CheckoutFlow";
import { BagButton } from "@/bag/BagDrawer";
import s from "./page.module.css";

export const metadata: Metadata = { title: "Checkout · joshuasol cube", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <a href="#main" className="skip">Skip to checkout</a>
      <header className={s.header}>
        <Link href="/" className={s.mark}>joshuasol</Link>
        <nav aria-label="Store" className={s.nav}>
          <Link href="/#range">Range</Link>
          <Link href="/#finishes">Finishes</Link>
          <Link href="/#buy">Buy</Link>
        </nav>
        <BagButton />
      </header>
      <main id="main" className={s.main}>
        <CheckoutFlow />
      </main>
    </>
  );
}
