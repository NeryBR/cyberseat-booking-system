const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

for (const owner of [false, true]) {
  const role = owner ? "owner" : "player";
  test(role + " profile layout, links and saved games", async (t) => {
    const browser = await chromium.launch({ channel: "chrome" });
    t.after(() => browser.close());
    const page = await browser.newPage({
      baseURL: "http://127.0.0.1:"+(process.env.TEST_PORT||3092),
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(8500);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const nick = "W".repeat(20);
    const account = page.locator(".cs-account");
    const heading = account.locator(".cs-banner h1");
    const edit = account.getByRole("button", { name: /Редактировать/i });
    const games = account.locator('input[name="game"]');
    const selected = () => games.evaluateAll((inputs) =>
      inputs.filter((input) => input.checked).map((input) => input.value).sort()
    );
    const destinations = owner
      ? ["/preview/owner", "/clubs"]
      : ["/bookings", "/players", "/tournaments"];
    const link = (path) => account.locator('a[href="' + path + '"]:visible').first();
    const profile = async () => {
      await heading.waitFor();
      assert.equal((await heading.innerText()).trim(), nick);
      const add = account.locator(".game-add");
      if (owner) assert.equal(await add.count(), 0);
      else await add.waitFor();
    };
    await page.goto("/register");
    if (owner) {
      await account.getByRole("button", { name: "Владелец клуба" }).click();
    }
    await account.locator('[name="nick"]').fill(nick);
    for (const game of await games.all()) await game.check();
    const all = await selected();
    assert.ok(all.includes("CS2") && all.includes("Apex Legends"));
    await account.getByRole("button", { name: /Создать профиль/ }).click();
    await profile();
    await page.reload();
    await profile();

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await edit.click({ trial: true });
      for (const path of destinations) {
        await link(path).click({ trial: true });
      }
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        const root = document.documentElement;
        const nodes = [root, ...document.querySelectorAll(
          ".cs-account, .cs-banner, .cs-banner h1, .games-box"
        )];
        return nodes.filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.tagName, el.className, el.scrollWidth, el.clientWidth]);
      });
      assert.deepEqual(overflow, [], role + " overflow at " + width + "px");
    }

    await edit.click();
    await games.first().waitFor({ state: "attached" });
    assert.deepEqual(await selected(), all);
    await account.locator('input[name="game"][value="CS2"]').uncheck();
    await account.getByRole("button", { name: /Сохранить/ }).click();
    await profile();
    await page.reload();
    await profile();
    for (const path of destinations) {
      await link(path).click();
      await page.waitForURL("**" + path);
      await page.goto("/profile");
      await profile();
    }
    await edit.click();
    await games.first().waitFor({ state: "attached" });
    assert.deepEqual(await selected(), all.filter((game) => game !== "CS2"));
    assert.deepEqual(errors, []);
  });
}
