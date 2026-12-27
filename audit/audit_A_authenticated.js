const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const base = "http://127.0.0.1:5173";
const outDir = path.join(__dirname, "screens_A");
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const consoleErrors = [], badResponses = [], failedRequests = [];
  page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("response", r => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
  page.on("requestfailed", r => failedRequests.push(`${r.method()} ${r.url()} ${r.failure()?.errorText || ""}`));

  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("mahasiswa@example.com");
  await page.locator("#password").fill("GantiSaya123!");
  await Promise.all([
    page.waitForResponse(r => r.url().includes("/api/v1/auth/login") && r.request().method() === "POST"),
    page.getByRole("button", { name: "Masuk ke Portal" }).click(),
  ]);
  await page.waitForLoadState("networkidle");
  const loginUrl = page.url();
  const loginBody = (await page.locator("body").innerText()).slice(0, 500);

  const routes = [
    ["/dashboard", "dashboard"],
    ["/cari-referensi", "cari_referensi"],
    ["/peminjaman-saya", "peminjaman_saya"],
    ["/riwayat-peminjaman", "riwayat_peminjaman"],
    ["/bebas-pustaka", "bebas_pustaka"],
    ["/konsultasi-pustakawan", "konsultasi"],
    ["/notifikasi", "notifikasi"],
    ["/profil", "profil"],
  ];
  const routeResults = [];
  for (const [route, name] of routes) {
    await page.goto(base + route, { waitUntil: "networkidle", timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const body = (await page.locator("body").innerText().catch(() => "")).slice(0, 400);
    routeResults.push({ route, url: page.url(), body: body.replace(/\s+/g, " ") });
    await page.screenshot({ path: path.join(outDir, `A_auth_${name}_1280.png`), fullPage: true });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: path.join(outDir, `A_auth_${name}_375.png`), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 900 });
  }
  fs.writeFileSync(path.join(__dirname, "audit_A_authenticated.json"), JSON.stringify({
    loginUrl, loginBody: loginBody.replace(/\s+/g, " "), routeResults, consoleErrors, badResponses, failedRequests
  }, null, 2));
  await browser.close();
})();
