import type { Metadata } from "next";
import Link from "next/link";
import s from "./not-found.module.css";

export const metadata: Metadata = { title: "Page not found · joshuasol", robots: { index: false } };

export default function NotFound() {
  return (
    <main className={s.wrap}>
      <Link href="/" className={s.mark}>joshuasol</Link>
      <p className={s.code} aria-hidden="true">4<span>0</span>4</p>
      <h1 className={s.h1}>This page took a wrong turn.</h1>
      <p className={s.p}>Twenty moves can solve any cube. One click gets you back to ours.</p>
      <Link href="/" className={s.cta}>Back to the cube</Link>
    </main>
  );
}
