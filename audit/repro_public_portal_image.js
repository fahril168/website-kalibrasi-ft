const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
  const hero = page.locator('img[src="/ftuho.jpeg"]');
  console.log("FTUHO_COUNT", await hero.count());
  if (await hero.count()) {
    console.log("FTUHO_COMPLETE", await hero.evaluate((img) => img.complete));
    console.log("FTUHO_NATURAL_SIZE", await hero.evaluate((img) => `${img.naturalWidth}x${img.naturalHeight}`));
  }
  await page.screenshot({ path: "audit/repro_public_portal_ftuho.png", fullPage: true });
  await browser.close();
})();
