const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("admin@example.com");
  await page.locator("#password").fill("password");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/auth/login")),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  await page.goto("http://localhost:5173/pengaturan-sistem", { waitUntil: "networkidle" });
  await page.getByLabel("Nama Perpustakaan").fill("Perpustakaan FT UHO - Uji");
  const putResponses = [];
  page.on("response", (response) => {
    if (response.request().method() === "PUT" && response.url().includes("/admin/settings/")) putResponses.push(`${response.status()} ${response.url()}`);
  });
  await page.getByRole("button", { name: "Simpan Pengaturan" }).click();
  await page.waitForTimeout(700);
  console.log("PUT_STATUSES", JSON.stringify(putResponses));
  console.log("NOTICE", (await page.locator("body").innerText()).includes("berhasil disimpan"));
  await browser.close();
})();
