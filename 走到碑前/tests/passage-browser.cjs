"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const gallery = path.resolve(process.argv[2] || path.join(__dirname,".."));
const url = pathToFileURL(path.join(gallery,"Walk_into_the_Calligraphy_Gallery.html")).href;

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
    args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
  try {
    const page=await browser.newPage({viewport:{width:1100,height:760},reducedMotion:"reduce",offline:true});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const reader=page.locator("#archive-viewer");
    async function go(hash) {
      await page.goto(url+hash);
      await page.waitForFunction(()=>!!window.museumNavigation);
    }
    async function standAtReading() {
      const focus=await page.evaluate(()=>MuseumReader.state());
      await page.getByRole("button",{name:"到案前看这一段"}).click();
      await reader.waitFor({state:"hidden"});
      await page.waitForFunction(work=>selected.id===work && !museum.traveling && !walkPlan &&
        !inspection && !new URLSearchParams(location.hash.slice(1)).has("read"),focus.work);
      const actual=await page.evaluate(()=>({
        focus:MuseumNavigation.paperFocus(selected.scroll,camera),
        room:museum.roomId,walkable:museumWorld.walkable(camera.x,camera.z)
      }));
      assert.equal(actual.walkable,true);
      assert.equal(actual.focus.roll,focus.roll);
      assert.ok(Math.abs(actual.focus.u-focus.u)<.0001,JSON.stringify({focus,actual}));
      return actual;
    }
    await go("#show=huang-solo&work=hanshan-pang");
    await page.waitForFunction(()=>selected?.id==="hanshan-pang");
    const origin=await page.evaluate(()=>({...camera}));
    async function openRollEnd() {
      await page.locator("#work-toggle").click();
      await page.getByRole("button",{name:"查看卷面原图"}).click();
      await page.locator("#archive-roll-end").click();
    }
    await openRollEnd();
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!location.hash.includes("read="));
    assert.deepEqual(await page.evaluate(()=>({...camera})),origin);
    await openRollEnd();
    const end=await standAtReading();
    assert.equal(end.room,"huang-solo");
    assert.ok(Math.abs(origin.x-(await page.evaluate(()=>camera.x)))>1,"Visitor moved along the desk");

    await go("#show=seal&read=shi-gu-wen&roll=1&u=0.25");
    await reader.waitFor({state:"visible"});
    await page.locator("#archive-roll-choice").selectOption("1");
    await page.locator("#archive-roll-end").click();
    const second=await standAtReading();
    assert.equal(second.room,"seal");
    assert.equal(second.focus.roll,2);

    await go("#show=hall");
    await page.evaluate(()=>museumNavigation.openReader(exhibits.find(work=>work.id==="hanshan-pang"),true,{roll:1,u:0}));
    assert.equal((await standAtReading()).focus.u,0,"An inventory reader can reach the recorded image edge");

    await go("#read=yan-ta");
    await reader.waitFor({state:"visible"});
    assert.equal(await page.locator("#archive-go-to-passage").isVisible(),false);
    const invalid=await page.evaluate(()=>{
      const failures=[];
      for(const p of museumWorld.placements.filter(p=>p.scroll?.fixed)){
        for(let roll=1;roll<=p.scroll.rolls.length;roll++) {
          for(const u of [0,.23,.5,.81,1]){
            const target=MuseumNavigation.passageAnchor(p.scroll,{roll,u});
            const reading=MuseumNavigation.paperFocus(p.scroll,stopPose(target));
            if(!atFloor(target.x,target.z) || reading.roll!==roll || Math.abs(reading.u-u)>.0001) {
              failures.push({place:p.id,roll,u,reading});
            }
          }
        }
      }
      return failures;
    });
    assert.deepEqual(invalid,[]);
    await go("#show=huang-solo&work=hanshan-pang");
    await page.waitForFunction(()=>selected?.id==="hanshan-pang");
    await page.emulateMedia({reducedMotion:"no-preference"});
    await openRollEnd();
    const next=await page.evaluate(()=>MuseumReader.state());
    await page.getByRole("button",{name:"到案前看这一段"}).click();
    await page.waitForFunction(()=>museum.traveling && !!walkPlan);
    await page.waitForFunction(()=>!museum.traveling && !walkPlan);
    const arrived=await page.evaluate(()=>MuseumNavigation.paperFocus(selected.scroll,camera));
    assert.equal(arrived.roll,next.roll);
    assert.ok(Math.abs(arrived.u-next.u)<.0001);
    assert.deepEqual(errors,[]);
    console.log("Offline passage return passed on single and double handscrolls, unphotographed margins, all reading aisles, ordinary Escape, and animated walking.");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
