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
  console.log("STATUS_MODAL", await page.getByRole("heading", { name: "Ubah Status Eksemplar" }).isVisible());
  console.log("STATUS_MODAL_TEXT", (await page.locator("body").innerText()).includes("Ubah Status Eksemplar"));
  await page.screenshot({ path: "audit/repro_manage_copies_status_modal_debug.png", fullPage: true });
  await page.getByRole("button", { name: "Batal" }).click();

  await page.getByRole("button", { name: "Tambah Eksemplar" }).click();
  console.log("FORM_MODAL", await page.getByRole("heading", { name: "Tambah Eksemplar" }).isVisible());
  await page.getByRole("button", { name: "Batal" }).click();

  await page.getByRole("button", { name: "Edit" }).first().click();
  console.log("EDIT_MODAL", await page.getByRole("heading", { name: "Edit Eksemplar" }).isVisible());
  await page.getByRole("button", { name: "Batal" }).click();

  await browser.close();
})();
