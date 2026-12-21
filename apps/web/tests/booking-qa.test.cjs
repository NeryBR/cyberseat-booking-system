const { test } = require("node:test");
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = "http://127.0.0.1:" + (process.env.TEST_PORT || 3092);
const day = (offset) => new Date(Date.now() + (offset * 24 + 5) * 3600000).toISOString().slice(0, 10);
const query = "?players=2&duration=60&time=20:00&date=";

async function open(t, path) {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(10000);
  await p.goto(base + path);
  return p;
}

test("CS-01 expired booking links cannot book a replacement slot", async t => {
  const p = await open(t, "/club/orbit" + query + day(-1));
  await p.locator(".session-times [role=alert]").waitFor();
  assert.match(await p.innerText(".session-title"), /20:00 – 21:00/);
  assert.match(await p.innerText(".ob-tools"), /2 игрока/);
  assert.ok(await p.locator(".ob-tools .btn").isDisabled());
  await p.locator(".number-row button").first().click();
  assert.ok(await p.getByRole("button", { name: "Забронировать", exact: true }).isDisabled());
});

test("CS-06 venue return restores catalogue filters", async t => {
  const p = await open(t, "/clubs" + query + day(1) + "&q=Orbit&adjacent=yes&game=CS2");
  await p.getByRole("link", { name: "Orbit Arena", exact: true }).click();
  await p.locator(".ob-links a").click();
  await p.waitForURL("**/clubs?**");
  const params = new URL(p.url()).searchParams;
  assert.equal(params.get("q"), "Orbit");
  assert.equal(params.get("game"), "CS2");
  assert.equal(params.get("adjacent"), "yes");
  assert.equal(await p.locator("input[name=q]").first().inputValue(), "Orbit");
});

test("CS-07 venue session survives reload", async t => {
  const p = await open(t, "/club/orbit" + query + day(1) + "#reserve");
  await p.waitForSelector("[data-scene=ready]");
  await p.click(".session-toggle");
  await p.locator(".session-slots button").filter({ hasText: "23:00" }).click();
  const url = new URL(p.url());
  assert.equal(url.searchParams.get("time"), "23:00");
  assert.equal(url.hash, "#reserve");
  await p.reload();
  assert.match(await p.innerText(".session-title"), /23:00/);
});
