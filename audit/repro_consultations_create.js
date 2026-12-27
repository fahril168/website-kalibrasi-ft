const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("mahasiswa@example.com");
  await page.locator("#password").fill("password");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/auth/login")),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  await page.goto("http://localhost:5173/konsultasi-pustakawan", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Konsultasi Baru" }).click();
  const modal = page.getByRole("heading", { name: "Buat Topik Konsultasi Baru" }).locator("..").locator("..");
  const textInputs = modal.locator("input.field, textarea.field");
  await textInputs.nth(0).fill("Audit Konsultasi Referensi");
  await textInputs.nth(1).fill("Mohon rekomendasi referensi ASTM untuk material komposit.");
  await modal.locator("select.field").selectOption({ label: "Referensi Skripsi" });
  const responses = [];
  page.on("response", (response) => {
    if (response.url().includes("/consultations") && ["POST"].includes(response.request().method())) responses.push(`${response.status()} ${response.request().method()} ${response.url()}`);
  });
  await modal.getByRole("button", { name: "Kirim Konsultasi" }).click();
  await page.waitForTimeout(900);
  console.log("RESPONSES", JSON.stringify(responses));
  console.log("NOTICE", (await page.locator("body").innerText()).includes("Konsultasi berhasil dikirim"));
  await browser.close();
})();
