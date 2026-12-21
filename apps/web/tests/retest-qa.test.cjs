const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const baseURL = "http://127.0.0.1:" + (process.env.TEST_PORT || 3092);
const date = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
const club = "/club/orbit?players=5&duration=60&time=20:00&date=" + date;
async function open(t, path) {
  const b = await chromium.launch({ channel: "chrome" });
  t.after(() => b.close());
  const ctx = await b.newContext({ baseURL, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  p.context().setDefaultTimeout(5500);
  await p.goto(path);
  return p;
}
test("QA2-01 smaller party updates ticket", async (t) => {
  const p = await open(t, club);
  await p.click(".ob-tools .btn");
  await p.getByRole("button", { name: /Состав, 5/ }).click();
  await p.getByText("1 игрок", { exact: true }).click();
  await p.click(".room-panel .btn");
  await p.waitForSelector("dialog[open]");
  assert.equal(await p.locator(".number-row [aria-pressed=true]").count(), 1);
  assert.match(await p.innerText("dialog[open]"), /1\s?200/);
});
test("QA2-06 cancellation cannot cross start", async (t) => {
  const p = await open(t, club);
  await p.click(".ob-tools .btn");
  await p.click(".room-panel .btn");
  await p.locator("dialog[open] .btn").first().click();
  await p.click(".ob-notice a");
  await p.click(".visit-body .btn");
  const start = Date.parse(date + "T20:00:00+05:00");
  await p.clock.setFixedTime(new Date(start));
  await p.locator("dialog[open] .btn").first().click();
  await p.waitForSelector("dialog[open]", { state: "hidden" });
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("orbit-bookings-v1"))[0].cancelled,
    ),
    false,
  );
  await p.reload();
  await p.getByText("Идёт сеанс", { exact: true }).waitFor();
  assert.equal(await p.locator(".visit-body .btn").count(), 0);
});
test("QA2-02 concurrent avatar and cover", async (t) => {
  const a = await open(t, "/register");
  await a.fill("[name=nick]", "Player");
  await a.click(".cs-fields form .btn");
  await a.click(".player-camera");
  await a.locator(".player-covers").getByText("Клуб").click();
  const b = await a.context().newPage();
  await b.goto("/profile");
  await b.click(".player-camera");
  await b
    .locator(".player-custom .player-upload input")
    .setInputFiles("public/compact.webp");
  await b.locator(".avatar-crop").getByText("Применить").click();
  await b.click(".player-custom>.btn");
  await b.waitForSelector(".player-avatar img");
  await a.click(".player-custom>.btn");
  await a.waitForSelector(".player-camera");
  const profile = await a.evaluate(
    () => JSON.parse(localStorage.getItem("cyberseat-profile-v1")).profiles[0],
  );
  assert.equal(profile.cover, "club");
  assert.ok(profile.avatar);
});
async function listing(t) {
  const p = await open(t, "/preview/owner");
  for (const [k, v] of Object.entries({
    name: "Orbit",
    address: "Алматы",
    about: "24/7",
    zone0: "VIP · · Bootcamp ·  · Pro",
    spec0: "RTX",
    count0: "2",
    price0: "1000",
  }))
    await p.fill(".cs-owner [name=" + k + "]", v);
  const send = async () => {
    await p.getByText("Посмотреть страницу клуба").click();
    await p.getByRole("button", { name: "В тестовую очередь" }).click();
    await p.getByText("Открыть очередь модерации").waitFor();
  };
  await send();
  return { p, send };
}
test("QA2-03 zone names with separators", async (t) => {
  const { p } = await listing(t);
  await p.goto("/preview/admin");
  assert.ok(await p.getByRole("button", { name: "Одобрить" }).isEnabled());
});
test("QA2-04 duplicate submission", async (t) => {
  const { p, send } = await listing(t);
  await p.getByText("Вернуться к редактированию").click();
  await send();
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("cyberseat-demo-review-v1")).length,
    ),
    1,
  );
});
test("QA2-05 repeated Enter keeps post", async (t) => {
  const p = await open(t, "/players");
  await p.click(".mates button.btn");
  await p.fill(".mates-dialog [name=nick]", "Storm");
  await p.fill(".mates-dialog textarea", "CS2 вечером, ищу команду");
  await p.click(".mates-dialog [type=submit]");
  const del = p.getByRole("button", { name: /Удалить объявление/ });
  await del.press("Enter");
  await p.getByText("Отмена", { exact: true }).first().waitFor();
  assert.equal(
    await p.evaluate(() => document.activeElement.innerText),
    "Отмена",
  );
  await p.keyboard.press("Enter");
  await del.waitFor();
});
test("QA2-07 Kazakh legal navigation", async (t) => {
  const p = await open(t, "/legal/privacy?lang=kk");
  assert.equal(
    await p
      .locator(".legal-nav a")
      .first()
      .evaluate((el) => el.closest("[lang]").lang),
    "kk",
  );
});
