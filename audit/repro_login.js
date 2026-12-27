const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const badResponses = [];
  const consoleErrors = [];
  page.on("response", (response) => {
    if (response.status() >= 400) badResponses.push(`${response.status()} ${response.request().method()} ${response.url()}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  const aside = page.locator("aside");
  const asideBox = await aside.boundingBox();
  console.log("ASIDE_BOX", JSON.stringify(asideBox));
  console.log("BODY", (await page.locator("body").innerText()).slice(0, 900));
  console.log("CONSOLE_ERRORS", JSON.stringify(consoleErrors));
  console.log("BAD_RESPONSES", JSON.stringify(badResponses));
  await page.screenshot({ path: "audit/repro_login.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "audit/repro_login_375.png", fullPage: true });
  await browser.close();
})();
