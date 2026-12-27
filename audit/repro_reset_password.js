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
  await page.goto("http://localhost:5173/tambah-edit-pengguna/6", { waitUntil: "networkidle" });
  const password = page.locator('input[type="password"]');
  await password.fill("ResetAudit123!");
  page.once("dialog", (dialog) => dialog.accept());
  const responsePromise = page.waitForResponse((response) =>
    response.url().includes("/reset-password") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Reset Kata Sandi" }).click();
  const response = await responsePromise;
  await page.waitForTimeout(300);
  console.log("RESET_STATUS", response.status());
  console.log("NOTICE", (await page.locator("body").innerText()).includes("Kata sandi pengguna berhasil direset"));
  await browser.close();
})();
