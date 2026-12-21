const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

test("player profile editor cancels drafts and persists saved changes", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:"+(process.env.TEST_PORT||3092),
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const form = page.locator(".cs-fields form");
  const nick = form.locator("input[name=nick]");
  const bio = form.locator("textarea[name=bio]");
  const game = form.locator('input[name=game][value="CS2"]');
  const banner = page.locator(".cs-banner");
  const covers = page.locator(".player-covers button");
  const savedNick = "W".repeat(20);
  const savedBio = "Люблю играть в команде. Ищу тиммейтов для вечерних матчей.";
  const stored = () =>
    page.evaluate(() => localStorage.getItem("cyberseat-profile-v1"));
  const edit = async () => {
    await page.getByRole("button", { name: /Редактировать/ }).click();
    await bio.waitFor();
  };
  const checkWidth = async (state) => {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        const targets = document.querySelectorAll(
          "html, .cs-account, .cs-banner, .cs-fields, .cs-fields form, .player-covers",
        );
        return [...targets]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [
            el.tagName,
            el.className,
            el.scrollWidth,
            el.clientWidth,
          ]);
      });
      assert.deepEqual(overflow, [], state + " overflows at " + width + "px");
    }
  };

  await page.goto("/register");
  await nick.fill("BeforeEdit");
  await form.getByRole("button", { name: /Создать профиль/ }).click();
  await banner.waitFor();
  const original = await stored();
  assert.ok(original);
  const avatar = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 72;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#4499ee";
    ctx.fillRect(0, 0, 96, 72);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  async function draft() {
    await nick.fill(savedNick);
    await bio.fill(savedBio);
    await game.check();
    await covers.nth(1).click();
    await page.locator(".edit-picture input[type=file]").setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: Buffer.from(avatar, "base64"),
    });
    await page
      .locator(".avatar-crop")
      .getByRole("button", { name: "Применить" })
      .click();
    await page
      .locator('.player-avatar img[src^="data:image/"]')
      .first()
      .waitFor();
    assert.equal(await covers.nth(1).getAttribute("aria-pressed"), "true");
  }

  await edit();
  await draft();
  await checkWidth("editor");
  await page.getByRole("button", { name: "Отмена", exact: true }).click();
  await banner.waitFor();
  assert.equal(
    await stored(),
    original,
    "Cancel must leave the stored profile intact",
  );
  assert.equal((await banner.locator("h1").innerText()).trim(), "BeforeEdit");
  await edit();
  assert.equal(await bio.inputValue(), "");
  assert.equal(await game.isChecked(), false);
  assert.equal(await covers.first().getAttribute("aria-pressed"), "true");
  await draft();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await banner.locator("h1").filter({ hasText: savedNick }).waitFor();
  await page.reload();
  await banner.waitFor();
  assert.equal((await banner.locator("h1").innerText()).trim(), savedNick);
  await banner.getByText(savedBio, { exact: true }).waitFor();
  const image = banner.locator(".player-avatar img");
  await image.waitFor();
  assert.ok(
    await image.evaluate(async (el) => {
      await el.decode();
      return el.naturalWidth > 0 && el.naturalHeight > 0;
    }),
  );
  await checkWidth("saved profile");
  await edit();
  assert.equal(await nick.inputValue(), savedNick);
  assert.equal(await bio.inputValue(), savedBio);
  assert.equal(await game.isChecked(), true);
  assert.equal(await covers.nth(1).getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
});
