const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 940 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => assert.fail(e.message));
    const go = async (path) => {
      await p.goto(
        "http://127.0.0.1:" + (process.env.TEST_PORT || 3092) + path,
      );
      await p.waitForTimeout(420);
    };
    const check = async (name) => {
      for (const width of [1280, 860, 390, 320]) {
        await p.setViewportSize({ width, height: 940 });
        await p.waitForTimeout(150);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + width,
        );
        if (process.env.SHOTS && [1280, 390].includes(width))
          await p.screenshot({
            path: process.env.SHOTS + "/" + name + width + ".png",
            fullPage: true,
          });
      }
    };
    await go("/clubs?players=4");
    await check("clubs");
    await p.click(".orbit-image button");
    await p.click(".catalogue-heading button");
    await p.waitForSelector(".orbit-item");
    await p.click(".cs-criteria button");
    await p.click(".cs-search .btn");
    await p.waitForURL("**/search?*");
    assert.equal(new URL(p.url()).searchParams.get("adjacent"), "yes");
    await p.waitForSelector(".orbit-image button[aria-pressed=true]");
    await p.click(".cs-scout .city");
    await p
      .locator(".cs-city-pop .cs-option")
      .filter({ hasText: "Астана" })
      .click();
    await p.waitForSelector(".orbit-none");
    await go("/players?city=Алматы");
    await check("players");
    await p.click(".squad-recruit");
    await p.fill(".mates-search input", "zzz");
    await go("/tournaments");
    await check("cup");
    await p.getByRole("button", { name: "Правила" }).click();
    await p.waitForSelector(".cup-rules");
    await check("rules");
    console.log("OK");
  } finally {
    await b.close();
  }
})();
