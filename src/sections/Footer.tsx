import s from "./sections.module.css";

export function Footer() {
  return (
    <footer className={s.footer}>
      <p className={s.mark}>joshuasol</p>
      <p>Speedcubes by joshuasol. Orders open soon.</p>
      <p><a href="/CREDITS.md">Credits</a> · Powered by SynQuanta AI</p>
    </footer>
  );
}
