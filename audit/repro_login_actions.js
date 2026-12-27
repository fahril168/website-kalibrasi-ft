const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.getByPlaceholder("E1E100001 atau nama@example.com").fill("admin@example.com");
  await page.locator("#password").fill("GantiSaya123!");
  const successPromise = page.waitForResponse((response) =>
    response.url().includes("/auth/login") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Masuk ke Portal" }).click();
  const success = await successPromise;
  await page.waitForTimeout(500);
  console.log("SUCCESS_STATUS", success.status());
  console.log("SUCCESS_URL", page.url());

  const failureContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const failurePage = await failureContext.newPage();
  await failurePage.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await failurePage.getByPlaceholder("E1E100001 atau nama@example.com").fill("admin@example.com");
  await failurePage.locator("#password").fill("password-salah");
  const failurePromisePage = failurePage.waitForResponse((response) =>
    response.url().includes("/auth/login") && response.request().method() === "POST"
  );
  await failurePage.getByRole("button", { name: "Masuk ke Portal" }).click();
  const failure = await failurePromisePage;
  await failurePage.waitForTimeout(300);
  console.log("FAILURE_STATUS", failure.status());
  console.log("FAILURE_MESSAGE", (await failurePage.locator("body").innerText()).toLowerCase().includes("salah"));
  await browser.close();
})();
