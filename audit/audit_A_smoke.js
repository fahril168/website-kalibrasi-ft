const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const base = "http://127.0.0.1:5173";
const outDir = path.join(__dirname, "screens_A");
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const routes = [
  ["A01", "bebas_pustaka", "/bebas-pustaka"],
  ["A02", "detail_konsultasi", "/konsultasi-pustakawan/1"],
  ["A03", "detail_peminjaman", "/peminjaman-saya/1"],
  ["A04", "detail_pengajuan", "/bebas-pustaka"],
  ["A05", "dashboard_mahasiswa", "/dashboard"],
  ["A06", "konsultasi", "/konsultasi-pustakawan"],
  ["A07", "notifikasi", "/notifikasi"],
  ["A08", "peminjaman_saya", "/peminjaman-saya"],
  ["A09", "pencarian_referensi", "/cari-referensi"],
  ["A10", "pengajuan_bebas_pustaka", "/bebas-pustaka/pengajuan"],
  ["A11", "profil_mahasiswa", "/profil"],
  ["A12", "riwayat_peminjaman", "/riwayat-peminjaman"],
  ["A13", "surat_bebas_pustaka", "/bebas-pustaka"],
  ["A14", "verifikasi_surat", "/verifikasi-surat/not-a-real-code"],
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  for (const [id, name, route] of routes) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const consoleErrors = [];
    const failedRequests = [];
    const badResponses = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
    page.on("requestfailed", (r) => failedRequests.push(`${r.method()} ${r.url()} ${r.failure()?.errorText || ""}`));
    page.on("response", (r) => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
    let status = "LULUS";
    let detail = "";
    try {
      const response = await page.goto(base + route, { waitUntil: "networkidle", timeout: 15000 });
      await page.waitForTimeout(500);
      const url = page.url();
      const body = (await page.locator("body").innerText().catch(() => "")).slice(0, 300);
      const hasLogin = /masuk|login/i.test(body);
      if (!response || response.status() >= 400) status = "GAGAL";
      if (/Masuk|Login/i.test(body) && url.includes("/login")) status = "TIDAK DIUJI";
      if (/Halaman tidak ditemukan|Not Found|404/i.test(body)) status = "BELUM ADA";
      detail = `HTTP ${response?.status()}; url=${url}; body=${body.replace(/\s+/g, " ").slice(0, 180)}`;
      await page.screenshot({ path: path.join(outDir, `${id}_${name}_1280.png`), fullPage: true });
      await page.setViewportSize({ width: 375, height: 812 });
      await page.screenshot({ path: path.join(outDir, `${id}_${name}_375.png`), fullPage: true });
    } catch (e) {
      status = "TIDAK DIUJI";
      detail = `exception=${e.message}`;
    }
    results.push({ id, name, route, status, detail, consoleErrors, failedRequests, badResponses });
    await page.close();
  }
  fs.writeFileSync(path.join(__dirname, "audit_A_results.json"), JSON.stringify(results, null, 2));
  await browser.close();
})();
