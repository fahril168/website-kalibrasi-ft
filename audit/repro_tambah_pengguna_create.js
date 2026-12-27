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
  await page.goto("http://localhost:5173/tambah-edit-pengguna", { waitUntil: "networkidle" });

  const fields = page.locator("input.field");
  await fields.nth(0).fill("Pengguna Audit Baru");
  await fields.nth(1).fill("E1E999999");
  await fields.nth(2).fill("pengguna.audit.new@example.com");
  await page.locator("select.field").nth(0).selectOption({ label: "mahasiswa" });
  await page.locator("select.field").nth(1).selectOption({ label: "Teknik Mesin" });
  await fields.nth(3).fill("Audit123!");

  const responsePromise = page.waitForResponse((response) =>
    response.url().includes("/api/v1/admin/users") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Simpan Data Pengguna" }).click();
  const response = await responsePromise;
  await page.waitForTimeout(300);
  console.log("CREATE_STATUS", response.status());
  console.log("NOTICE", (await page.locator("body").innerText()).includes("Pengguna berhasil ditambahkan"));
  await browser.close();
})();
