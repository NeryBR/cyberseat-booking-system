const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
test("cover crop and persistence across both editors", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 360, height: 780 } });
  p.setDefaultTimeout(6500);
  await p.goto("http://127.0.0.1:"+(process.env.TEST_PORT||3092)+"/register");
  await p.fill("[name=nick]", "Player");
  await p.click(".cs-fields form .btn");
  await p.click(".player-camera");
  const file = p.locator(".cover-pick input");
  const modal = p.locator(".banner-crop");
  await file.setInputFiles("public/hero.webp");
  await modal.getByText("Отмена").click();
  await p.locator(".player-custom[open]").waitFor();
  await file.setInputFiles("public/hero.webp");
  await modal.getByRole("button", { name: "Увеличить" }).click();
  await modal.locator("canvas").press("ArrowUp");
  await modal.getByText("Применить").click();
  await p.click(".player-custom>.btn");
  const cover = p.locator(".player-cover.custom-cover");
  await cover.waitFor();
  assert.deepEqual(
    await cover.evaluate(async (el) => {
      const i = new Image();
      i.src = el.style.backgroundImage.slice(5, -2);
      await i.decode();
      return [i.width, i.height];
    }),
    [1650, 300],
  );
  for (const width of [320,390,768,1440]) {
    await p.setViewportSize({width,height:900});
    assert.ok(await cover.evaluate(el=>el.offsetWidth===el.parentElement.clientWidth && el.parentElement.scrollWidth<=el.parentElement.clientWidth+1), "cover overflow at "+width);
  }
  await p.click(".cs-banner button");
  await p.getByText("Подогнать", { exact: true }).click();
  await modal.getByRole("button", { name: "Увеличить" }).click();
  await modal.getByText("Применить").click();
  await file.setInputFiles("public/summit.webp");
  await modal.getByText("Применить").click();
  await p.click(".edit-save .btn");
  await cover.waitFor();
  await p.reload();
  await cover.waitFor();
  await p.click(".cs-banner button");
  await p.click(".player-covers button");
  await p.click(".edit-save .btn");
  await p.locator(".player-cover:not(.custom-cover)").waitFor();
});
