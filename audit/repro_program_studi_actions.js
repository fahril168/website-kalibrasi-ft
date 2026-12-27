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
  await page.goto("http://localhost:5173/program-studi", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "Tambah Program Studi" }).click();
  await page.getByLabel("Nama Program Studi").fill("Program Studi Audit");
  const createPromise = page.waitForResponse((response) =>
    response.url().includes("/admin/study-programs") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Simpan Prodi" }).click();
  const createResponse = await createPromise;
  await page.waitForTimeout(300);
  console.log("CREATE_STATUS", createResponse.status());
  console.log("CREATE_VISIBLE", (await page.locator("body").innerText()).includes("Program Studi Audit"));

  await page.getByRole("button", { name: "Tambah Program Studi" }).click();
  await page.getByLabel("Nama Program Studi").fill("Program Studi Audit");
  await page.getByRole("button", { name: "Simpan Prodi" }).click();
  await page.waitForTimeout(300);
  const row = page.locator("tr").filter({ hasText: "Program Studi Audit" }).first();
  await row.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Nama Program Studi").fill("Program Studi Audit Diperbarui");
  const editPromise = page.waitForResponse((response) =>
    response.url().includes("/admin/study-programs/") && response.request().method() === "PATCH"
  );
  await page.getByRole("button", { name: "Simpan Perubahan" }).click();
  const editResponse = await editPromise;
  await page.waitForTimeout(300);
  console.log("EDIT_STATUS", editResponse.status());
  console.log("EDIT_VISIBLE", (await page.locator("body").innerText()).includes("Program Studi Audit Diperbarui"));
  await browser.close();
})();
