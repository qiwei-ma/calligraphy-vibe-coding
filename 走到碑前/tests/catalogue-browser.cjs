"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const file = name => pathToFileURL(path.join(root, name)).href;

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({offline: true, reducedMotion: "reduce"});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const entry = file("Walk_into_the_Calligraphy_Gallery.html");
    await page.goto(entry);
    await page.locator("#catalogue-toggle").click();
    await page.locator("#browse-art").click();
    const search = page.locator("#work-search");
    async function results(query) {
      await search.fill(query);
      return page.locator("#exhibits [data-exhibit-id]").evaluateAll(items => items.map(i => i.dataset.exhibitId));
    }
    for (const [common, alternate, id] of [
      ["苏轼", "蘇軾", "hanshi"], ["苏轼", "蘇東坡", "hanshi"],
      ["颜真卿", "顔真卿", "jizhi"], ["颜真卿", "顏真卿", "yan"],
      ["祭侄文稿", "祭姪季明文稿", "jizhi"], ["书谱", "《書譜》", "sun-shupu"],
      ["兰亭", "蘭亭集序", "lanting-dingwu"], ["兰亭", "蘭亭敘", "lanting-shenlong"],
      ["古诗四帖", "古詩四首", "zhang-xu-gushi-sitie-detail"],
      ["九成宫", "九成宮", "jiu-cheng"], ["文徵明", "文征明", "su-qianchibi"]
    ]) {
      const expected = await results(common);
      assert.ok(expected.includes(id), common);
      assert.deepEqual(await results(alternate), expected, alternate);
    }
    await results("蘭亭　神龍");
    await page.locator('#exhibits [data-exhibit-id="lanting-shenlong"]').click();
    assert.ok((await page.locator("#museum-dialog-title").textContent()).includes("神龙本"));
    await page.locator("#museum-dialog-close").click();
    await results("蘇軾");
    await page.locator("#filter").selectOption("唐");
    await page.getByRole("button", {name:"取消当前筛选"}).click();
    assert.equal(await search.inputValue(), "蘇軾");
    assert.ok(await page.locator('#exhibits [data-exhibit-id="hanshi"]').count());
    await results("XYZ");
    await page.getByRole("button", {name:"清除搜索"}).click();
    assert.equal(await page.locator("#exhibits button").count(), 100);

    await page.goto(file("馆藏影像核对.html"));
    await page.locator("#q").fill("祭姪季明文稿");
    assert.equal(await page.locator("tbody tr:visible").count(), 1);

    await page.goto(entry+"#show=song-masters&stop=dong-songmasters");
    await page.locator("#tour-toggle").click();
    await page.getByRole("button", {name:/支.*前赤壁赋|前赤壁赋.*两人接笔处/}).click();
    await page.waitForFunction(() => selected.id === "su-qianchibi" && !museum.traveling && !walkPlan);
    const onPaper = () => page.evaluate(() => MuseumNavigation.paperFocus(selected.scroll,camera).u);
    const join = 10170 / 13933;
    assert.ok(Math.abs(await onPaper() - join) < .0001, "branch and mini-map stop face the photographed join");
    await page.locator("#work-toggle").click();
    await page.getByRole("button",{name:"走到补书与苏书交接处"}).click();
    await page.waitForFunction(() => !museum.traveling && !walkPlan);
    await page.locator("#work-toggle").click();
    await page.getByRole("button",{name:"查看卷面原图"}).click();
    assert.ok(Math.abs((await page.evaluate(() => MuseumReader.state())).u - join) < .0001);
    await page.locator("#archive-zoom").click();
    await page.locator("#archive-zoom").click();
    assert.ok(Math.abs((await page.evaluate(() => MuseumReader.state())).u - join) < .001);
    assert.deepEqual(errors, []);
    console.log("Catalogue variants, destination and filters, Red Cliff stop, desk and full-roll focus verified offline.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
