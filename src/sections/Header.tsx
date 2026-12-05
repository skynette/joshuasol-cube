import { BagButton } from "@/bag/BagDrawer";
import s from "./sections.module.css";

export function Header() {
  return (
    <header className={s.header}>
      <a href="#top" className={s.mark}>joshuasol</a>
      <nav aria-label="Sections" className={s.nav}>
        <a href="#range">Range</a>
        <a href="#finishes">Finishes</a>
        <a href="#buy">Buy</a>
      </nav>
      <BagButton />
    </header>
  );
}
