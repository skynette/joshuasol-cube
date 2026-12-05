// Screenshots each section of the built site at a scroll fraction: node scripts/shots.mjs <outDir> [w] [h]
import { chromium } from "@playwright/test";
const [out = "shots", w = "1440", h = "900"] = process.argv.slice(2);
const stops = [["hero", 0], ["hero", 0.35], ["hero", 0.8], ["pieces", 0.4], ["solve", 0.3], ["solve", 0.6], ["range", 0.3], ["finishes", 0.3], ["desk", 0.25], ["buy", 0.1]];
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
await page.goto("http://localhost:4173/");
await page.waitForSelector("html[data-stage=ready]", { timeout: 30000 });
for (const [id, f] of stops) {
  await page.evaluate(([id, f]) => {
    const el = document.querySelector(`[data-section="${id}"]`);
    window.scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * f);
  }, [id, f]);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${w}x${h}-${id}-${f}.png` });
}
await browser.close();
