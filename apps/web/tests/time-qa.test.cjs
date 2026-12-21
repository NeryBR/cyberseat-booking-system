const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

test("CS-04 Tab preserves time and arrows change only the focused wheel", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(4000);
      const date = new Date(Date.now() + 2 * 86400000).toISOString().slice(0,10);
      await page.goto("http://127.0.0.1:" + (process.env.TEST_PORT || 3092) + "/clubs?date=" + date + "&time=19:00");
      const open = page.getByRole("button", {name:"Начало, 19:00"});
      for (const edit of [false, true]) {
        await open.click();
        await page.locator(".cs-wheels").waitFor();
        await page.keyboard.press("Tab");
        await page.waitForTimeout(300);
        if (edit) await page.keyboard.press("ArrowUp");
        await page.keyboard.press("Tab");
        if (edit) await page.keyboard.press("ArrowUp");
        await page.keyboard.press("Tab");
        await page.waitForTimeout(300);
        assert.equal(await page.evaluate(() => document.activeElement.innerText), "Применить");
        await page.keyboard.press("Enter");
        await page.getByRole("button", {name: edit ? "Начало, 20:01" : "Начало, 19:00"}).waitFor();
      }
      await page.close();
    }
  } finally { await browser.close(); }
});
