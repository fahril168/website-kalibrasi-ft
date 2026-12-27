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
  await page.getByRole("button", { name: "Tambah Eksemplar" }).click();
  await page.locator("select").filter({ hasText: "Pilih buku" }).selectOption({ index: 1 });
  const fields = page.locator("input.field");
  await fields.nth(0).fill("AUDIT-COPY-001");
  await fields.nth(1).fill("Rak Audit · Lantai 1");
  await fields.nth(2).fill("2026-12-26");
  const responsePromise = page.waitForResponse((response) =>
    response.url().includes("/copies") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Simpan Eksemplar" }).click();
  const response = await responsePromise;
  await page.waitForTimeout(300);
  console.log("ADD_STATUS", response.status());
  console.log("NOTICE", (await page.locator("body").innerText()).includes("Eksemplar berhasil ditambahkan"));
  await browser.close();
})();
