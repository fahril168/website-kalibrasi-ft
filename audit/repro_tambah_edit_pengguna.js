const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const consoleErrors = [];
  const badResponses = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) badResponses.push(`${response.status()} ${response.request().method()} ${response.url()}`);
  });

  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("admin@example.com");
  await page.locator("#password").fill("GantiSaya123!");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/auth/login")),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  await page.goto("http://localhost:5173/tambah-edit-pengguna", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  console.log("URL", page.url());
  console.log("BODY", (await page.locator("body").innerText()).slice(0, 1400));
  console.log("CONSOLE_ERRORS", JSON.stringify(consoleErrors));
  console.log("BAD_RESPONSES", JSON.stringify(badResponses));
  await page.screenshot({ path: "audit/repro_tambah_edit_pengguna.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "audit/repro_tambah_edit_pengguna_375.png", fullPage: true });
  await browser.close();
})();
