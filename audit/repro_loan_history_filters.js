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
  await page.goto("http://localhost:5173/riwayat-peminjaman", { waitUntil: "networkidle" });
  await page.getByPlaceholder("Cari judul buku atau no. transaksi...").fill("0001");
  await page.waitForTimeout(300);
  console.log("SEARCH_VISIBLE", (await page.locator("body").innerText()).includes("TRX-0001"));
  await page.getByLabel("Filter Status").selectOption("Ditolak");
  await page.waitForTimeout(300);
  console.log("FILTER_VISIBLE", (await page.locator("body").innerText()).includes("Ditolak"));
  await browser.close();
})();
