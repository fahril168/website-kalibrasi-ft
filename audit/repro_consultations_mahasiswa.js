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
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("mahasiswa@example.com");
  await page.locator("#password").fill("password");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/auth/login")),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  await page.goto("http://localhost:5173/konsultasi-pustakawan", { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  console.log("URL", page.url());
  console.log("BODY", (await page.locator("body").innerText()).slice(0, 1400));
  console.log("CONSOLE_ERRORS", JSON.stringify(consoleErrors));
  console.log("BAD_RESPONSES", JSON.stringify(badResponses));
  await page.getByRole("button", { name: "Konsultasi Baru" }).click();
  console.log("MODAL", await page.getByRole("heading", { name: "Buat Topik Konsultasi Baru" }).isVisible());
  await page.screenshot({ path: "audit/repro_consultations_mahasiswa.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "audit/repro_consultations_mahasiswa_375.png", fullPage: true });
  await browser.close();
})();
