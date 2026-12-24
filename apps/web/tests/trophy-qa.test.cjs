const { chromium } = require("playwright-core");
const test = require("node:test");
const assert = require("node:assert/strict");
for (const mode of ["webgl", "fallback"]) {
  test("Tournament trophy stays clear of title: " + mode, async t => {
    const b = await chromium.launch({channel:"chrome",args:mode==="fallback"?["--disable-webgl"]:["--enable-unsafe-swiftshader"]});
    t.after(()=>b.close());
    const p=await b.newPage({reducedMotion:"reduce"});
    await p.goto("http://127.0.0.1:"+(process.env.TEST_PORT||3092)+"/tournaments");
    await p.waitForFunction(mode==="fallback"?"document.querySelector('.orbit-trophy img')?.naturalWidth":"!document.querySelector('.orbit-trophy img') && document.querySelector('.orbit-trophy canvas')?.width",null,{timeout:6500});
    for(const width of [1440,1040,1024,768,390,320]){
      await p.setViewportSize({width,height:900});
      await p.waitForTimeout(160);
      if(process.env.SHOTS&&[1440,320].includes(width)) await p.locator(".cup-hero").screenshot({path:process.env.SHOTS+"/"+mode+width+".png"});
      const box=await p.locator(".orbit-trophy "+(mode==="fallback"?"img":"canvas")).boundingBox();
      const title=await p.locator(".cup-hero h1").evaluate(h=>{const r=document.createRange();r.selectNodeContents(h);return r.getBoundingClientRect().toJSON()});
      assert.ok(box.y+box.height<=title.top || box.x>=title.right, width+"px");
    }
  });
}
