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
  await page.getByLabel("Kode Prodi").fill("E1X9");
  await page.getByLabel("Nama Program Studi").fill("Program Studi Audit Lengkap");
  await page.getByLabel("Jenjang").fill("S1");
  await page.getByLabel("Fakultas").fill("Fakultas Teknik");
  await page.getByLabel("Ketua Program Studi").fill("Dr. Audit, M.T.");
  const createPromise = page.waitForResponse((response) =>
    response.url().includes("/admin/study-programs") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Simpan Prodi" }).click();
  const createResponse = await createPromise;
  await page.waitForTimeout(300);
  console.log("CREATE_STATUS", createResponse.status());

  const row = page.locator("tr").filter({ hasText: "Program Studi Audit Lengkap" }).first();
  await row.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Ketua Program Studi").fill("Prof. Audit Baru");
  const editPromise = page.waitForResponse((response) =>
    response.url().includes("/admin/study-programs/") && response.request().method() === "PATCH"
  );
  await page.getByRole("button", { name: "Simpan Perubahan" }).click();
  const editResponse = await editPromise;
  await page.waitForTimeout(300);
  console.log("EDIT_STATUS", editResponse.status());

  const updatedRow = page.locator("tr").filter({ hasText: "Program Studi Audit Lengkap" }).first();
  page.once("dialog", (dialog) => dialog.accept());
  const deletePromise = page.waitForResponse((response) =>
    response.url().includes("/admin/study-programs/") && response.request().method() === "DELETE"
  );
  await updatedRow.getByRole("button", { name: "Nonaktifkan" }).click();
  const deleteResponse = await deletePromise;
  await page.waitForTimeout(300);
  console.log("DELETE_STATUS", deleteResponse.status());
  await browser.close();
})();
