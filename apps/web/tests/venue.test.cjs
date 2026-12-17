const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 920 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => assert.fail(e.message));
    const base = "http://127.0.0.1:" + (process.env.TEST_PORT || 3092);
    const date = new Date(Date.now() + 29 * 3600000).toISOString().slice(0, 10);
    await p.goto(
      base + "/club/orbit?players=3&date=" + date + "&time=21:00&duration=180",
    );
    await p.waitForSelector("[data-scene=ready]");
    await p.click(".session-toggle");
    await p
      .locator(".session-slots button")
      .filter({ hasText: "23:00" })
      .click();
    await p.click(".session-toggle");
    await p.click(".ob-tools .btn");
    assert.equal(await p.locator(".number-row [aria-pressed=true]").count(), 3);
    assert.match(await p.innerText(".session-title"), /02:00/);
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/" + name + ".png",
          fullPage: true,
        });
    };
    for (const width of [1280, 860, 390, 320]) {
      await p.setViewportSize({ width, height: 920 });
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(350);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "overflow " + width,
      );
      await shot("venue" + width);
      await p
        .locator(".hall-view")
        .evaluate((el) => el.scrollIntoView({ block: "center" }));
      await p.waitForTimeout(250);
      const pin = p.locator(".hall-pins span").nth(1);
      const key = p.locator(".number-row button").nth(1);
      for (const expected of ["false", "true"]) {
        const box = await pin.boundingBox();
        await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await p.waitForFunction(
          (value) =>
            document
              .querySelectorAll(".number-row button")[1]
              .getAttribute("aria-pressed") === value,
          expected,
        );
        assert.equal(await key.getAttribute("aria-pressed"), expected);
      }
    }
    await p.click(".room-panel .btn");
    await p.waitForSelector("dialog[open]");
    await p.waitForTimeout(220);
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + "/confirm320.png" });
    await p.locator("dialog[open] .btn").first().click();
    await p.click(".ob-notice a");
    await p.waitForSelector(".visit[open] .cs-pass");
    assert.equal(
      await p.locator(".visit[open]").getAttribute("id"),
      new URL(p.url()).hash.slice(1),
    );
    console.log("Midnight booking and direct ticket OK");
  } finally {
    await b.close();
  }
})();
