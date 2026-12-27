const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("admin@example.com");
  await page.locator("#password").fill("GantiSaya123!");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/auth/login")),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  await page.goto("http://localhost:5173/manajemen-pengguna", { waitUntil: "networkidle" });

  await page.getByPlaceholder("Cari nama, email, atau NIM/NIP...").fill("Raka");
  await page.getByRole("button", { name: "Cari" }).click();
  await page.waitForTimeout(300);
  console.log("SEARCH_BODY", (await page.locator("body").innerText()).includes("Raka Pratama Wijaya"));

  await page.getByLabel("Filter Peran").selectOption({ label: "Mahasiswa" });
  await page.getByLabel("Filter Status").selectOption("aktif");
  await page.getByRole("button", { name: "Cari" }).click();
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  console.log("FILTER_BODY", body.includes("Mahasiswa") && body.includes("Aktif"));
  await browser.close();
})();
