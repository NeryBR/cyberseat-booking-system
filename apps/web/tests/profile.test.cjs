const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const context = await b.newContext({
      viewport: { width: 1250, height: 920 },
      reducedMotion: "reduce",
    });
    const p = await context.newPage();
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => assert.fail(e.message));
    const go = async (path) => {
      await p.goto(
        "http://127.0.0.1:" + (process.env.TEST_PORT || 3092) + path,
      );
      await p.waitForTimeout(380);
    };
    const check = async (name) => {
      for (const width of [1250, 375, 320]) {
        await p.setViewportSize({ width, height: 920 });
        await p.waitForTimeout(120);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + width,
        );
        if (process.env.SHOTS && width !== 320)
          await p.screenshot({
            path: process.env.SHOTS + "/" + name + width + ".png",
            fullPage: true,
          });
      }
    };
    await go("/login");
    await p.click('a[href="/register"]');
    await p.waitForSelector("[name=nick]");
    await check("register");
    await p.fill("[name=nick]", "Alibi");
    await p.click("input[value=CS2]");
    await p.click(".cs-fields form .btn");
    await p.waitForSelector(".cs-banner");
    await check("profile");
    await p.click(".cs-banner button");
    await p.fill("[name=nick]", "Astra");
    await p.click(".cs-fields form .btn");
    await p.waitForSelector('h1:has-text("Astra")');
    await go("/preview/owner");
    await check("owner");
    for (const n of [
      "name",
      "address",
      "about",
      "zone0",
      "spec0",
      "count0",
      "price0",
    ])
      await p.fill(
        "[name=" + n + "]",
        ["count0", "price0"].includes(n) ? "10" : "Test Name",
      );
    await p.getByText("Посмотреть страницу клуба").click();
    await p.click(".cs-submit button");
    await p.click(".cs-submit a");
    await p.waitForSelector("[name=note]");
    await check("admin");
    await p.fill("[name=note]", "Проверь адрес");
    await p.getByText("Вернуть на доработку").click();
    await p.getByText("Проверь адрес").waitFor();
    await p.getByText("Вернуть в очередь").click();
    await p.getByText("Одобрить", { exact: true }).click();
    await p.getByText("Вернуть в очередь").waitFor();
    await p.evaluate(() =>
      localStorage.setItem(
        "orbit-bookings-v1",
        JSON.stringify([
          {
            start: Date.now() + 3600000,
            end: Date.now() + 7200000,
            id: crypto.randomUUID(),
            price: 2400,
            seats: [1, 2],
            cancelled: false,
          },
        ]),
      ),
    );
    await go("/profile");
    const tab = await p.context().newPage();
    await tab.goto(p.url());
    await tab.waitForSelector(".cs-banner");
    await p.getByRole("button", { name: "Выйти" }).click();
    await p.waitForURL("**/login");
    await tab.waitForSelector('a.enter[href="/login"]');
    await tab.close();
    await p.reload();
    await p.getByRole("button", { name: "Войти как Astra" }).click();
    await p.waitForSelector('.cs-banner h1:has-text("Astra")');
    await go("/bookings");
    await p.click(".visit summary");
    await p.waitForSelector(".cs-pass svg");
    await check("pass");
    await p.click(".visit-body .btn");
    await p.locator("dialog[open] .btn").first().click();
    await p.waitForSelector('.visit:has-text("Отменена")');
    assert.equal(await p.locator(".cs-pass").count(), 0);
    console.log("OK");
  } finally {
    await b.close();
  }
})();
