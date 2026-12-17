const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  pages = require("../src/shared/shell/pages.json");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      reducedMotion: "reduce",
      viewport: { width: 320, height: 800 },
    });
    const errors = [],
      links = new Set(),
      base = "http://127.0.0.1:" + (process.env.TEST_PORT || "3092");
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 && !r.request().isNavigationRequest())
        errors.push(r.url());
    });
    for (let path of Object.keys(pages).filter((s) => s != "/preview/club")) {
      const res = await p.goto(base + path);
      assert.equal(res.status(), 200, path);
      await p.waitForTimeout(230);
      for (let href of await p
        .locator("a[href]")
        .evaluateAll((els) =>
          els
            .filter((a) => a.origin === location.origin)
            .map((a) => a.pathname),
        ))
        links.add(href);
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        errors.push(path + " overflow");
      if (path === "/preview/owner") {
        for (const name of [
          "name",
          "address",
          "about",
          "zone0",
          "spec0",
          "count0",
          "price0",
        ])
          await p
            .locator("[name=" + name + "]")
            .fill(["count0", "price0"].includes(name) ? "10" : "Test Name", {
              timeout: 3000,
            });
        await p.getByText("Посмотреть страницу клуба").click();
        await p.locator('h1:has-text("Test Name")').waitFor({ timeout: 3500 });
      }
    }
    for (const path of [
      ...links,
      "/robots.txt",
      "/sitemap.xml",
      "/not-found-check",
      "/events",
      "/venues",
      "/owner",
      "/preview/club",
    ]) {
      const res = await p.request.get(base + path, { maxRedirects: 0 });
      const status = res.status();
      if (
        ["/preview/club", "/not-found-check"].includes(path)
          ? status !== 404
          : ![200, 307, 308].includes(status)
      )
        errors.push([path, status]);
    }
    console.log(links.size, errors);
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})();
