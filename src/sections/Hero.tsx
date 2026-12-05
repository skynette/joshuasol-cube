import s from "./sections.module.css";

export function Hero() {
  return (
    <section data-section="hero" id="top" className={`${s.section} ${s.heroSection}`} style={{ ["--h" as string]: "220vh" }} aria-labelledby="hero-title">
      <div className={s.sticky}>
        <picture className={s.poster} data-testid="hero-poster">
          <source media="(orientation: portrait)" srcSet="/stills/poster-hero-portrait.webp" width={1080} height={2338} />
          <img src="/stills/poster-hero.webp" alt="The joshuasol box on a white plinth" fetchPriority="high" width={1920} height={1080} />
        </picture>
        <div className={s.heroCopy} data-out="0.3,0.52">
          <h1 id="hero-title" className={s.heroTitle}><span className={s.eyebrow}>joshuasol</span> cube 3×3</h1>
          <p className={s.heroSub}>A speedcube that turns light and stops where you mean it to.</p>
        </div>
        <div className={s.heroFoot} data-out="0.2,0.4">
          <a href="#buy" className={s.primary}>Buy · from $24</a>
          <a href="#range" className={s.secondary}>See the range</a>
          <span className={s.hint} aria-hidden="true">Scroll to open</span>
        </div>
      </div>
    </section>
  );
}
