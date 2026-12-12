"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const root = process.argv[2] || path.join(__dirname, "..");
const entry = pathToFileURL(path.resolve(root, "Walk_into_the_Calligraphy_Gallery.html")).href;

async function run() {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_PATH,
    args:["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]});
  try {
    const context = await browser.newContext({offline:true, viewport:{width:1100, height:760}});
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
    const compare = page.locator("#passage-comparison");
    const trigger = page.locator("#archive-compare");
    const getFocus = () => page.evaluate(() => MuseumReader.state());
    const back = () => page.evaluate(() => history.back());
    const forward = () => page.evaluate(() => history.forward());
    for (const id of ["lanting-shenlong", "lanting-dingwu"]) {
      const phone = id === "lanting-dingwu";
      if (phone) await page.setViewportSize({width:390, height:750});
      await page.goto(entry + "#read=" + id + "&roll=1&u=0.43&size=detail");
      await trigger.waitFor();
      const original = await getFocus();
      await trigger.click();
      await compare.waitFor();
      await page.waitForFunction(() => {
        const images = [...document.querySelectorAll("#passage-plates img")];
        return images.length === 3 && images.every(img => img.complete && img.naturalWidth > 0);
      });
      const plates = compare.locator("figure");
      assert.equal(await plates.count(), 2);
      // The ink column crosses two photographic tiles. The rubbing is on tile 14.
      assert.deepEqual(await plates.locator("img").evaluateAll(images =>
        images.map(img => new URL(img.src).pathname.split("/").slice(-2).join("/"))),
      ["lanting-shenlong/read-02.webp", "lanting-shenlong/read-03.webp", "lanting-dingwu/read-14.webp"]);
      if (phone) {
        const panels = work => compare.locator('[data-work="' + work + '"]');
        assert.equal(await panels(id).isVisible(), true);
        assert.equal(await panels("lanting-shenlong").isVisible(), false);
        await compare.getByRole("button", {name:"神龙本"}).click();
        assert.equal(await panels("lanting-shenlong").isVisible(), true);
        assert.equal(await panels(id).isVisible(), false);
        await page.keyboard.press("Escape");
      } else {
        assert.equal(await plates.nth(0).isVisible(), true);
        assert.equal(await plates.nth(1).isVisible(), true);
        await compare.getByRole("button", {name:"返回原卷"}).click();
      }
      await compare.waitFor({state:"hidden"});
      assert.deepEqual(await getFocus(), original);
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
      await forward();
      await compare.waitFor();
      assert.equal(await compare.getAttribute("data-selected"), phone ? "lanting-shenlong" : id);
      await back();
      await compare.waitFor({state:"hidden"});
      assert.deepEqual(await getFocus(), original);
    }
    // Open through the actual exhibit controls. Two browser steps lead back to the desk.
    await page.goto(entry + "#show=wang-lineage&work=lanting-shenlong");
    await page.locator("#work-toggle").click();
    await page.locator("#positions").getByRole("button", {name:"查看卷面原图"}).click();
    const reader = page.locator("#archive-viewer");
    await trigger.waitFor();
    const deskReading = await getFocus();
    await trigger.click();
    await compare.waitFor();
    await back();
    await compare.waitFor({state:"hidden"});
    assert.deepEqual(await getFocus(), deskReading);
    await back();
    await reader.waitFor({state:"hidden"});
    assert.equal(await page.evaluate(() => museum.roomId), "wang-lineage");
    await forward();
    await reader.waitFor();
    assert.equal(await compare.isVisible(), false);
    await forward();
    await compare.waitFor();
    await page.goto(entry + "#read=hanshi");
    await page.waitForFunction(() => MuseumReader.state()?.work === "hanshi");
    assert.equal(await compare.isVisible(), false);
    assert.equal(await trigger.isVisible(), false);
    assert.deepEqual(errors, []);
    console.log("两本兰亭同句离线对读通过：桌面并列、手机切换、三个高清图块、原卷字位与焦点恢复。");
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
