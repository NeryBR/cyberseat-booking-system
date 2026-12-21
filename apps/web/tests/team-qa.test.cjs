const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function open(t, path) {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const ctx = await browser.newContext({
    baseURL: "http://127.0.0.1:" + (process.env.TEST_PORT || 3092),
    reducedMotion: "reduce",
  });
  ctx.setDefaultTimeout(7500);
  async function tab(url = path) {
    const page = await ctx.newPage();
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    return page;
  }
  return [await tab(), tab];
}

test("CS-02: tournament drafts survive another tab registering", async (t) => {
  const [a, tab] = await open(t, "/tournaments");
  const b = await tab();
  async function fill(page, name) {
    await page.getByLabel("Название команды").fill(name);
    const players = page.getByPlaceholder("Никнейм", { exact: true });
    for (let i = 0; i < 5; i++) await players.nth(i).fill(name + i);
  }
  await fill(a, "Alpha");
  await fill(b, "Bravo");
  const submit = (page) => page.getByRole("button", { name: "Зарегистрировать команду" }).click();
  await submit(b);
  await a.getByText("Состав турнира обновлён в другой вкладке.").waitFor();
  assert.equal(await a.getByLabel("Название команды").inputValue(), "Alpha");
  assert.deepEqual(await a.getByPlaceholder("Никнейм", { exact: true }).evaluateAll(
    els => els.map(el => el.value)
  ), ["Alpha0", "Alpha1", "Alpha2", "Alpha3", "Alpha4"]);
  await submit(a);
  await b.getByText("Состав турнира обновлён в другой вкладке.").waitFor();
  await b.locator("h3").filter({ hasText: "Alpha" }).first().waitFor();
});

test("CS-08: invitation has an accessible name", async (t) => {
  const [a] = await open(t, "/players");
  await a.getByRole("button", { name: "Пригласить по ссылке" }).click();
  await a.getByRole("dialog", { name: "Приглашение" }).waitFor();
});

test("CS-05: stale nickname edit cannot overwrite a teammate", async (t) => {
  const [a, tab] = await open(t, "/players");
  const b = await tab("/players#join=" + await a.evaluate(() => sessionStorage.getItem("lobby")));
  const button = (page, name) => page.getByRole("button", { name, exact: true });
  await b.getByPlaceholder("Введи ник").fill("Tim");
  await button(b, "Присоединиться").click();
  for (const [page, nick] of [[a, "Tim-A"], [b, "Tim-B"]]) {
    await button(page, "Игрок Tim").click();
    await page.getByPlaceholder("Введи ник").fill(nick);
  }
  await button(b, "Сохранить").click();
  await a.locator('.lineup [aria-label="Игрок Tim-B"]').waitFor();
  await button(a, "Сохранить").click();
  await a.getByRole("alert").filter({ hasText: "Состав изменился" }).waitFor();
  await a.reload();
  await button(a, "Игрок Tim-B").waitFor();
});
