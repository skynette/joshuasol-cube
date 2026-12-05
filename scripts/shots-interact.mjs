// Screenshots of the interactive states: node scripts/shots-interact.mjs <outDir> <w> <h>
import { chromium } from "@playwright/test";
const [out, w, h] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const to = async (id, f) => { await page.evaluate(([id, f]) => { const el = document.querySelector(`[data-section="${id}"]`); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * f); }, [id, f]); await page.waitForTimeout(400); await page.evaluate(([id, f]) => { const el = document.querySelector(`[data-section="${id}"]`); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * f); }, [id, f]); await page.waitForTimeout(1200); };
await page.goto("http://localhost:4173/");
await page.waitForSelector("html[data-stage=ready]");
await to("solve", 0.9); await to("range", 0.25);
await page.screenshot({ path: `${out}/${w}-range.png` });
await page.locator("#range").getByRole("button", { name: /^pyraminx/ }).click(); await page.waitForTimeout(1400);
await page.screenshot({ path: `${out}/${w}-range-focus.png` });
await page.getByRole("button", { name: "Back to the range" }).click();
await to("finishes", 0.3); console.log("before g", await page.evaluate(() => [window.__journey.g, scrollY])); await page.locator("#finishes").getByRole("radio", { name: "Black" }).evaluate((e) => e.click()); await page.waitForTimeout(600);
console.log("finish g", await page.evaluate(() => [window.__journey.g, window.__journey.finish, scrollY]));
await page.screenshot({ path: `${out}/${w}-finish-black.png` });
await to("buy", 0.2); await page.locator("#buy").getByRole("radio", { name: /megaminx/ }).evaluate((e) => e.click()); await page.waitForTimeout(1400);
await page.screenshot({ path: `${out}/${w}-buy-mega.png` });
await browser.close();
