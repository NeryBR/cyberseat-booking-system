// Run against the local server with playwright-core installed and Chrome available.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const url = "http://127.0.0.1:" + (process.env.TEST_PORT || "3092") + "/";
test("Card edges stay clickable during hover, scroll, touch and keyboard navigation", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url);
  await p.waitForTimeout(1100);
  // Record the actual anchor that received each click without reloading the app.
  await p.evaluate(() => {
    window.targets = [];
    document.addEventListener(
      "click",
      (e) => {
        const a = e.target.closest(".poster");
        window.targets.push(a?.pathname);
        e.preventDefault();
      },
      true,
    );
  });
  for (const scroll of [0, 250]) {
    await p.evaluate((y) => scrollTo(0, y), scroll);
    await p.waitForTimeout(750);
    for (const a of await p.locator(".pack .poster").all()) {
      const href = await a.getAttribute("href");
      const points = await a.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          x = b.left + b.width / 2,
          y = b.top + b.height / 2;
        const edge = (dx, dy) => {
          let i = 0;
          while (
            i < 600 &&
            document
              .elementFromPoint(x + dx * i, y + dy * i)
              ?.closest(".poster") === el
          )
            i += 2;
          if (i < 20) throw Error("Blocked card center");
          return [x + dx * (i - 7), y + dy * (i - 7)];
        };
        return [edge(0, 1), edge(1, 0), edge(0, -1), edge(-1, 0), [x, y]];
      });
      for (const [x, y] of points) {
        await p.mouse.move(x, y);
        await p.waitForTimeout(100);
        await p.mouse.click(x, y);
        assert.equal(
          await p.evaluate(() => window.targets.pop()),
          href,
          href + " at " + x + "," + y,
        );
      }
    }
  }
  await p.close();
  const m = await browser.newPage({
    viewport: { width: 390, height: 850 },
    isMobile: true,
    hasTouch: true,
  });
  m.setDefaultTimeout(15000);
  await m.goto(url);
  await m.waitForTimeout(900);
  const active = () => m.locator(".pack .face").getAttribute("href");
  const rect = await m.locator(".pack .face").boundingBox();
  const cy = rect.y + rect.height / 2;
  await m.touchscreen.tap(rect.x - 22, cy);
  await m.waitForTimeout(450);
  assert.equal(await active(), "/players");
  const client = await m.context().newCDPSession(m);
  for (const [type, x] of [
    ["touchStart", 245],
    ["touchMove", 190],
    ["touchMove", 100],
    ["touchEnd", 0],
  ]) {
    await client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: cy }] : [],
    });
  }
  await m.locator('.pack .face[href="/clubs"]').waitFor();
  await m.locator(".pack .face").evaluate(async (el) => {
    await Promise.allSettled(
      el.getAnimations().map((animation) => animation.finished),
    );
  });
  assert.equal(await active(), "/clubs");
  await m.locator(".pack .face").tap();
  await m.waitForURL("**/clubs");
  await m.goto(url);
  await m.waitForTimeout(900);
  await m.locator(".poster-0").focus();
  await m.keyboard.press("ArrowRight");
  await m.waitForTimeout(500);
  assert.equal(await active(), "/tournaments");
  await m.keyboard.press("Enter");
  await m.waitForURL("**/tournaments");
});
