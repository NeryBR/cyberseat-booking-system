const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

test("public gaming links stay scoped to a local player", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:"+(process.env.TEST_PORT||3092),
    reducedMotion: "reduce",
    viewport: { width: 375, height: 840 },
  });
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const links = {
    steam: "https://steamcommunity.com/profiles/76561198000000001",
    faceit: "https://www.faceit.com/en/players/ArenaTest",
  };
  const add = page.locator(".games-box").getByRole("button", {
    name: "Добавить аккаунт",
    exact: true,
  });
  const dialog = page.locator("dialog[open]");
  const dismiss = async (trigger) => {
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await trigger.waitFor();
    assert.ok(await trigger.evaluate((el) => el === document.activeElement),
      "Escape should return focus to the opener");
  };
  const row = (game) => page.locator('.game-row[data-game="' + game + '"]');
  const profile = async (nick, register = true) => {
    await page.goto(register ? "/register" : "/login");
    await page.fill(".cs-fields [name=nick]", nick);
    await page.click(".cs-fields form .btn");
    await page.locator(".cs-banner h1").filter({ hasText: nick }).waitFor();
    await add.waitFor();
  };
  const logout = async () => {
    await page.getByRole("button", { name: "Выйти" }).click();
    await page.waitForURL("**/login");
    assert.equal(await page.locator(".games-box").count(), 0);
  };
  const fits = async (state) => {
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 840 });
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        return Math.max(...[document.documentElement, ...document.querySelectorAll(".games-box, .game-row, dialog[open]")].map(
          (node) => node.scrollWidth - node.clientWidth,
        ));
      });
      assert.ok(overflow <= 1, state + " at " + width + "px overflows by " + overflow);
    }
  };
  const verify = async (linked) => {
    for (const [game, url] of Object.entries(links)) {
      const link = row(game).locator("a");
      if (linked) await link.waitFor();
      assert.equal(await row(game).count(), linked ? 1 : 0);
      assert.equal(await link.count(), linked ? 1 : 0);
      if (linked) {
        assert.equal(await link.getAttribute("href"), url);
        assert.match(await row(game).innerText(), /Публичная ссылка/i);
      }
    }
  };

  await profile("PlayerFirst");
  await add.click();
  await dialog.locator("button[data-game=steam]").waitFor();
  await fits("game picker");
  await dismiss(add);
  await verify(false);
  for (const [game, url] of Object.entries(links)) {
    const item = row(game);
    await add.click();
    await dialog.locator("button[data-game=" + game + "]").click();
    const field = dialog.locator("input[name=account]");
    const save = dialog.locator("form button[type=submit]");
    await field.fill("https://example.invalid/wrong");
    await save.click();
    const alert = dialog.getByRole("alert");
    await alert.waitFor();
    assert.match(await alert.innerText(), game === "steam" ? /SteamID64/ : /FACEIT/);
    assert.equal(await item.locator("a").count(), 0);
    await fits(game + " invalid input");
    await field.fill(url);
    await save.click();
    await dialog.waitFor({ state: "hidden" });
    await item.locator("a").waitFor();
  }
  await verify(true);
  await fits("both linked");
  await logout();
  await profile("PlayerSecond");
  await verify(false);
  await logout();
  await profile("PlayerFirst", false);
  await verify(true);
  for (const game of Object.keys(links)) {
    const item = row(game);
    const remove = item.getByRole("button", {
      name: game === "steam" ? "Отключить Steam" : "Отключить FACEIT",
      exact: true,
    });
    await remove.click();
    await dismiss(remove);
    await remove.click();
    await dialog.waitFor();
    await fits(game + " confirmation");
    await dialog.getByRole("button", { name: "Отключить", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await item.locator("a").waitFor({ state: "detached" });
  }
  await page.reload();
  await add.waitFor();
  await verify(false);
  assert.deepEqual(errors, []);
});
