import s from "./sections.module.css";

export function Footer() {
  return (
    <footer className={s.footer}>
      <p className={s.mark}>joshuasol</p>
      <p>joshuasol is a made-up brand and this is a demo store. Nothing is sold, shipped or charged.</p>
      <p><a href="/CREDITS.md">Credits</a> · Powered by SynQuanta AI</p>
    </footer>
  );
}
