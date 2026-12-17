const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const ctx = await b.newContext({ reducedMotion: "reduce" });
    const p = await ctx.newPage(),
      base = "http://127.0.0.1:" + (process.env.TEST_PORT || "3092");
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => assert.fail(e.message));
    const click = (s) => p.locator(s).first().click(),
      btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
    const go = async (path) => {
      await p.goto(base + path);
      await p.waitForTimeout(330);
    };
    await go("/");
    await click(".group-size button:nth-child(3)");
    await click(".cs-search .btn");
    await p.waitForURL("**/search?*");
    assert.equal(new URL(p.url()).searchParams.get("players"), "3");
    const url = p.url();
    await click(".orbit-actions a");
    await p.waitForSelector("[data-scene=ready]");
    await click(".ob-tools .btn");
    console.log(
      "seats",
      await p.locator(".number-row [aria-pressed=true]").allInnerTexts(),
      await p.locator(".ob-total b").innerText(),
    );
    const twin = await ctx.newPage();
    await twin.goto(p.url());
    await twin.waitForTimeout(400);
    await twin.locator(".ob-tools .btn").click();
    await twin.locator(".room-panel .btn").click();
    await click(".room-panel .btn");
    await click("dialog[open] .btn");
    await p.waitForSelector(".ob-notice a");
    await twin.locator("dialog[open] .btn").first().click();
    await twin.waitForTimeout(350);
    assert.equal(
      await twin.evaluate(
        () => JSON.parse(localStorage.getItem("orbit-bookings-v1")).length,
      ),
      1,
    );
    await twin.close();
    console.log("conflict rejected");
    await go("/club/orbit");
    await p.waitForFunction(
      () =>
        document.querySelectorAll(".number-row button:disabled").length === 3,
    );
    await p.goto(url);
    await p.waitForSelector(
      '.orbit-text p[role=status]:has-text("Свободно 7")',
    );
    await go("/club/orbit#bookings");
    await click(".visit summary");
    await click(".visit-body .btn");
    await click("dialog[open] .btn");
    await p.waitForSelector('.visit:has-text("Отменена")');
    await go("/club/orbit");
    assert.equal(await p.locator(".number-row button:disabled").count(), 0);
    console.log("cancel OK");
    await go("/players");
    await click(".mates button.btn");
    await p.fill(".mates-dialog [name=nick]", "Storm");
    await p.fill(".mates-dialog textarea", "CS2 вечером, ищу команду");
    await click(".mates-dialog [type=submit]");
    await btn("В команду");
    await p.waitForSelector('.nick:has-text("Storm")');
    console.log("mates OK");
    await go("/tournaments");
    const inputs = p.locator('input[placeholder="Никнейм"]');
    console.log(
      "team",
      await inputs.evaluateAll((es) => es.map((e) => e.value)),
    );
    assert(
      (await inputs.evaluateAll((es) => es.map((e) => e.value))).includes(
        "Storm",
      ),
    );
    for (let t = 0; t < 4; t++) {
      if (t > 0) await btn("Добавить команду");
      await p.fill('[aria-label="Название команды"]', "Team" + t);
      for (let i = 0; i < 5; i++)
        if (!(await inputs.nth(i).inputValue()))
          await inputs.nth(i).fill("Player" + t + i);
      await btn("Зарегистрировать команду");
      await p.waitForSelector(".cup-team");
    }
    await btn("Сетка");
    await p.waitForTimeout(800);
    await p.locator(".cup-bracket button").nth(0).click();
    await p.locator(".cup-bracket button").nth(2).click();
    await p.locator(".cup-bracket button").nth(4).click();
    await p.locator(".cup-bracket button").nth(0).click();
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("orbit-cup-2026-v1")).wins[2],
      ),
      "Team0",
    );
    await go("/tournaments");
    await p.waitForTimeout(600);
  } finally {
    await b.close();
  }
})();
