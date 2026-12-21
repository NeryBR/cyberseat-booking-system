const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

test("CS-03 rejects blank club fields and blocks approval of legacy blanks", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + (process.env.TEST_PORT || 3092),
  });
  page.setDefaultTimeout(8000);
  await page.goto("/preview/owner");
  const form = page.locator(".cs-owner form");
  const fill = (key, value) => form.locator('[name="' + key + '"]').fill(value);
  const fields = {
    name: "Orbit",
    address: "Алматы",
    about: "24/7",
    zone0: "Основной",
    spec0: "RTX 4070",
  };
  for (const key of Object.keys(fields)) await fill(key, "   ");
  await fill("count0", "2");
  await fill("price0", "1000");
  const submit = () => form.getByText("Посмотреть страницу клуба").click();
  for (const [key, text] of Object.entries(fields)) {
    await submit();
    assert.equal(await form.locator("[required]:invalid").first().getAttribute("name"), key);
    await fill(key, "  " + text + "  ");
  }
  await submit();
  await page.getByRole("button", { name: "В тестовую очередь" }).click();
  const queue = "cyberseat-demo-review-v1";
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), queue);
  const [entry] = await read();
  assert.equal(entry.name, "Orbit");
  assert.equal(entry.zones[0], "Основной · RTX 4070 · 2 ПК · 1000 ₸/ч");
  await page.evaluate(({ queue, entry }) => {
    localStorage.setItem(queue, JSON.stringify([
      entry, { ...entry, id: "old", zones: ["Зал ·    · 2 ПК · 1000 ₸/ч"] },
    ]));
  }, { queue, entry });
  await page.goto("/preview/admin");
  const buttons = page.getByRole("button", { name: "Одобрить" });
  assert.ok(await buttons.nth(1).isDisabled());
  await buttons.first().click();
  assert.deepEqual((await read()).map((item) => item.stage), [1, 0]);
});
