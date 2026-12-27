const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("mahasiswa@example.com");
  await page.locator("#password").fill("password");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/auth/login")),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  await page.goto("http://localhost:5173/peminjaman-saya", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Selesai (1)" }).click();
  console.log("SelesaiVisible", (await page.locator("body").innerText()).includes("TRX-0001"));
  await page.getByRole("button", { name: "Semua (1)" }).click();
  await page.getByPlaceholder("Cari transaksi atau judul...").fill("Material");
  await page.waitForTimeout(300);
  console.log("SearchVisible", (await page.locator("body").innerText()).includes("Material Komposit"));
  await browser.close();
})();
