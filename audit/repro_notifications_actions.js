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
  await page.goto("http://localhost:5173/notifikasi", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Peminjaman" }).click();
  await page.waitForTimeout(300);
  console.log("FILTER_Peminjaman", (await page.locator("body").innerText()).includes("Peminjaman"));
  const responses = [];
  page.on("response", (response) => {
    if (response.request().method() === "PATCH" && response.url().includes("/notifications")) responses.push(`${response.status()} ${response.url()}`);
  });
  await page.getByRole("button", { name: "Tandai Semua Sudah Dibaca" }).click();
  await page.waitForTimeout(500);
  console.log("PATCHES", JSON.stringify(responses));
  console.log("NOTICE", (await page.locator("body").innerText()).includes("Semua notifikasi ditandai sudah dibaca"));
  await browser.close();
})();
