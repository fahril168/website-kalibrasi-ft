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
  await page.goto("http://localhost:5173/role-permission", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "Buat Peran Baru" }).click();
  await page.getByPlaceholder("Contoh: Asisten Pustakawan").fill("Peran Audit");
  const createPromise = page.waitForResponse((response) =>
    response.url().includes("/api/v1/admin/roles") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Simpan Peran" }).click();
  const createResponse = await createPromise;
  await page.waitForTimeout(300);
  console.log("CREATE_STATUS", createResponse.status());
  console.log("CREATE_NOTICE", (await page.locator("body").innerText()).includes("Peran baru berhasil ditambahkan"));

  await page.getByRole("button", { name: /Pustakawan/ }).click();
  await page.waitForTimeout(200);
  const checkbox = page.locator('input[type="checkbox"]').first();
  await checkbox.check();
  const savePromise = page.waitForResponse((response) =>
    response.url().includes("/permissions") && response.request().method() === "PUT"
  );
  await page.getByRole("button", { name: "Simpan Perubahan" }).click();
  const saveResponse = await savePromise;
  await page.waitForTimeout(300);
  console.log("SAVE_STATUS", saveResponse.status());
  console.log("SAVE_NOTICE", (await page.locator("body").innerText()).includes("berhasil diperbarui"));
  await browser.close();
})();
