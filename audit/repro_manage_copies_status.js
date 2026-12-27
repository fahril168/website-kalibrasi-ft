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
  await page.goto("http://localhost:5173/manajemen-eksemplar", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Ubah Status" }).first().click();
  console.log("MODAL", await page.getByRole("heading", { name: "Ubah Status Eksemplar" }).isVisible());
  await page.getByRole("button", { name: "Batal" }).click();
  console.log("MODAL_CLOSED", await page.getByRole("heading", { name: "Ubah Status Eksemplar" }).count() === 0);
  await browser.close();
})();
