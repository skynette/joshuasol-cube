import { test, expect } from "@playwright/test";

test("first load stays under 3 MB before any scroll", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  let bytes = 0;
  const seen: { url: string; size: number }[] = [];
  const urls = new Map<string, string>();
  cdp.on("Network.responseReceived", (e) => urls.set(e.requestId, e.response.url));
  cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; seen.push({ url: urls.get(e.requestId) ?? "?", size: e.encodedDataLength }); });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-stage", "ready", { timeout: 20_000 });
  await page.waitForLoadState("networkidle");
  const top = seen.sort((a, b) => b.size - a.size).slice(0, 6).map((x) => `${(x.size / 1024).toFixed(0)}KB ${x.url.replace(/^https?:\/\/[^/]+/, "")}`);
  console.log(`first load ${(bytes / 1024 / 1024).toFixed(2)} MB\n  ${top.join("\n  ")}`);
  expect(bytes).toBeLessThanOrEqual(3 * 1024 * 1024);
});

test("LCP under 2.5 s on a throttled phone", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("/", { waitUntil: "load", timeout: 60_000 });
  const lcp = await page.evaluate(() => new Promise<number>((resolve) => {
    let last = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) last = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    setTimeout(() => resolve(last), 1500);
  }));
  console.log(`LCP ${lcp.toFixed(0)} ms`);
  expect(lcp).toBeGreaterThan(0);
  expect(lcp).toBeLessThanOrEqual(2500);
  await ctx.close();
});
