import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  const btn = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const dialog = page.locator("dialog");
  page.on("requestfailed", (r) => console.log("failed", r.url(), r.failure()));
  await page.goto("http://localhost:4193");
  await page.waitForSelector(".ring");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));

  await btn("Log food");
  const input = page.getByLabel("Search foods");
  await input.fill("banana raw");
  await dialog
    .locator(".result")
    .filter({ hasText: "Bananas, raw" })
    .first()
    .click();
  await page.getByLabel("Quantity").fill("2");
  await dialog.getByText("Log food", { exact: true }).click();
  await page.getByText("1,822").waitFor();
  await page.reload();
  await page.getByText("1,822").waitFor();
  assert.match(await page.locator(".macro").first().innerText(), /45.7/);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const width of [320, 390, 768, 981, 1024, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    const w = await page.evaluate(() => document.body.scrollWidth);
    assert.equal(w, width);
  }
  await btn("Log food");
  if (process.env.LIVE)
    for (const q of ["3017620422003", "nutella"]) {
      await input.fill(q);
      await input.press("Enter");
      await page.waitForFunction(
        () =>
          !document
            .querySelector("[role=status]")
            ?.textContent.includes("Searching"),
        null,
        { timeout: 18000 },
      );
      assert.match(await dialog.innerText(), /Nutella/i);
    }
  await btn("Close");
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText("1,822").waitFor();
  await btn("Water 0 of 2,500 ml");
  await btn("+ 250 ml");
  await page.locator(".w0 strong").getByText("250").waitFor();
  await page.reload();
  assert.match(await page.locator(".w0").innerText(), /250/);
  console.log("offline persistence passed");
  await btn("My foods");
  await btn("Recipe");
  await dialog.getByLabel("Name").fill("Fruit plate");
  await dialog.getByLabel("Servings").fill("2");
  for (const name of ["Bananas, raw", "Apples, raw, with skin"]) {
    await btn("Add ingredient");
    await dialog.locator(".result").filter({ hasText: name }).first().click();
    await btn("Add ingredient");
  }
  await dialog.getByText("70.5 kcal per serving").waitFor();
  await btn("Save to collection");
  await btn("Log");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.getByText("Food logged", { exact: true }).waitFor();
  await btn("Exercise");
  await btn("Log exercise");
  await dialog.getByLabel("Exercise").fill("Walk");
  await dialog.getByLabel("Minutes").fill("30");
  await dialog.getByLabel("Calories").fill("120");
  await btn("Save");
  await page.getByText("120 kcal burned", { exact: false }).waitFor();
  await btn("Overview");
  await page.getByText("1,872").waitFor();
  await btn("Fasting");
  await btn("Start fast");
  await btn("End fast");
  await page.getByText("Start fast", { exact: true }).waitFor();
  await page.getByText("of 16 h", { exact: false }).waitFor();
  console.log("offline recipe, workout and fasting passed");
} finally {
  await browser.close();
}
