const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
test("avatar framing, discard, drag and save on mobile", async (t) => {
  const b = await chromium.launch({ channel: "chrome" });
  t.after(() => b.close());
  const p = await b.newPage({
    viewport: { width: 360, height: 760 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(6500);
  await p.goto("http://127.0.0.1:"+(process.env.TEST_PORT||3092)+"/register");
  await p.fill("[name=nick]", "Player");
  await p.click(".cs-fields form .btn");
  await p.click(".player-camera");
  const file = p.locator(".player-custom .player-upload input[type=file]");
  await file.setInputFiles("public/compact.webp");
  const crop = p.locator(".avatar-crop");
  await crop.getByText("Применить").waitFor();
  await p.keyboard.press("Escape");
  await crop.waitFor({ state: "hidden" });
  assert.equal(await p.locator(".player-custom .player-avatar img").count(), 0);
  const img = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 600;
    c.height = 200;
    const x = c.getContext("2d");
    ["red", "green", "blue"].forEach((v, i) => {
      x.fillStyle = v;
      x.fillRect(i * 200, 0, 200, 200);
    });
    return c.toDataURL().split(",")[1];
  });
  await file.setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(img, "base64"),
  });
  await crop.getByRole("button", { name: "Увеличить" }).click();
  const box = await crop.locator("canvas").boundingBox();
  await p.mouse.move(box.x + box.width * 0.08, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width * 0.94, box.y + box.height / 2, {
    steps: 5,
  });
  await p.mouse.up();
  await crop.getByText("Применить").click();
  await p.locator(".player-custom .player-avatar img").waitFor();
  await p.locator(".player-custom>.btn").click();
  const color = await p
    .locator(".cs-banner .player-avatar img")
    .evaluate(async (img) => {
      await img.decode();
      const c = document.createElement("canvas").getContext("2d");
      c.drawImage(img, 0, 0, 1, 1);
      return [...c.getImageData(0, 0, 1, 1).data];
    });
  assert.ok(color[0] > 200 && color[1] < 40, JSON.stringify(color));
});
