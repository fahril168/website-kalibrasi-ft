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
  const card = page.locator("text=Pengguna Audit Baru").locator("..").locator("..");
  await card.getByRole("link", { name: "Edit" }).click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  console.log("EDIT_URL", page.url());
  console.log("NAME", await page.locator("input.field").nth(0).inputValue());
  console.log("BODY_HAS_RESET", (await page.locator("body").innerText()).includes("Reset Kata Sandi"));
  await browser.close();
})();
