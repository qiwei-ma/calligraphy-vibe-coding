"use strict";
// Run with Playwright installed. CHROME_PATH selects local Chrome if desired.
// An optional directory argument exercises the exact same flow in an unpacked release.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const gallery=process.argv[2] || path.join(__dirname,"..");
const pageURL=pathToFileURL(path.resolve(gallery,"Walk_into_the_Calligraphy_Gallery.html")).href;
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || undefined,
    args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
  try {
    const context=await browser.newContext({viewport:{width:1100,height:760},reducedMotion:"reduce"});
    const page=await context.newPage();
    // Exercise the manual-copy fallback independent of system clipboard permissions.
    await page.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:{writeText:async()=>{throw new Error("Clipboard disabled");}},configurable:true}));
    const errors=[];
    page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack);});
    await context.route(/^https?:\/\//,r=>r.abort());
    const ready=()=>page.waitForFunction(()=>!!window.museumNavigation);
    const dialog=page.locator("#archive-viewer");
    const go=async hash=>{await page.goto(pageURL+hash);await ready();};
    await go("#show=huang-solo&work=hanshan-pang");
    const pose=await page.evaluate(()=>{
      const m=selected.scroll;
      camera=stopPose({x:m.x+.17,z:m.z+m.caseDepth/2+.6,lookAt:[m.x+.12,m.y,m.z]});
      render();return {...camera};
    });
    await page.locator("#menu-toggle").click();
    await page.locator("#game-menu [data-share-position]").click();
    const locationField=page.locator("#position-share-value");
    const groundLink=await locationField.inputValue();
    assert.ok(groundLink.startsWith("#show=huang-solo"));
    assert.ok(!groundLink.includes("file:"));
    await page.waitForFunction(()=>document.getElementById("position-share-status").textContent.includes("Ctrl+C"));
    assert.equal(await locationField.evaluate(el=>el.selectionEnd-el.selectionStart),groundLink.length);
    const sharedPage=await context.newPage();
    await sharedPage.goto(pageURL+groundLink);
    await sharedPage.waitForFunction(()=>!!window.museumNavigation);
    const copyPose=await sharedPage.evaluate(()=>({...camera}));
    for(const key of ["x","z","yaw","pitch"])assert.ok(Math.abs(copyPose[key]-pose[key])<.00002,JSON.stringify({key,pose,copyPose,groundLink}));
    await sharedPage.close();
    await page.locator("#position-share-close").click();
    await page.locator("#menu-toggle").click();
    const focus=await page.evaluate(()=>MuseumNavigation.paperFocus(selected.scroll,camera));
    await page.locator("#work-toggle").click();
    await page.getByRole("button",{name:"查看卷面原图"}).click();
    await dialog.waitFor({state:"visible"});
    assert.ok(Math.abs((await page.evaluate(()=>MuseumReader.state().u))-focus.u)<.01);
    await page.locator("#archive-viewer [data-share-position]").click();
    const readerLink=new URLSearchParams((await locationField.inputValue()).slice(1));
    assert.equal(readerLink.get("read"),"hanshan-pang");
    assert.ok(Math.abs(Number(readerLink.get("u"))-focus.u)<.001);
    await page.locator("#position-share-close").click();
    await page.goBack();await dialog.waitFor({state:"hidden"});
    assert.deepEqual(await page.evaluate(()=>({...camera})),pose);
    await page.goForward();await dialog.waitFor({state:"visible"});
    await page.reload();await ready();await dialog.waitFor({state:"visible"});
    await page.locator("#archive-viewer-close").click();await dialog.waitFor({state:"hidden"});
    await page.waitForFunction(()=>!new URLSearchParams(location.hash.slice(1)).has("read"));
    assert.deepEqual(await page.evaluate(()=>({...camera})),pose);
    const bent=await page.evaluate(()=>{
      openScrollOverhead(selected);
      inspectionZoom(1.4);
      return {pose:{...camera},zoom:inspection.zoom,phase:inspection.phase};
    });
    await page.evaluate(()=>openArchiveImage(selected));
    await dialog.waitFor({state:"visible"});
    await page.reload();await ready();
    await page.locator("#archive-viewer-close").click();
    await page.waitForFunction(()=>!location.hash.includes("read="));
    assert.deepEqual(await page.evaluate(()=>({pose:{...camera},zoom:inspection.zoom,phase:inspection.phase})),bent);
    await page.evaluate(()=>leaveInspection());
    const stood=await page.evaluate(()=>({...camera}));
    await page.evaluate(()=>museum.visit("song"));
    await page.waitForFunction(()=>museum.roomId==="song");
    assert.equal(await page.evaluate(()=>location.hash),"#show=song");
    await page.goBack();
    await page.waitForFunction(()=>museum.roomId==="huang-solo");
    assert.deepEqual(await page.evaluate(()=>({...camera})),stood);
    await go("#show=tang&stop=stele-back");
    await page.waitForFunction(()=>museum.roomId==="tang");
    assert.equal(await page.evaluate(()=>location.hash),"#show=tang&stop=stele-back");
    const restored=await page.evaluate(()=>({x:camera.x,z:camera.z,stop:museumWorld.stations.tang.find(s=>s.id==="stele-back")}));
    assert.equal(restored.x,restored.stop.x);assert.equal(restored.z,restored.stop.z);
    await go("#read=hanshan-pang&roll=1&u=0.35");
    await dialog.waitFor({state:"visible"});
    assert.ok(Math.abs((await page.evaluate(()=>MuseumReader.state().u))-.35)<.01);
    await page.locator("#archive-viewer-close").click();await dialog.waitFor({state:"hidden"});
    await page.waitForFunction(()=>!location.hash.includes("read="));
    await go("#read=hanshan-pang");
    await page.locator("#archive-locate").click();
    await page.locator("#museum-dialog").waitFor({state:"visible"});
    await page.locator("#museum-dialog-close").click();
    await go("#read=lu-ji-pingfu&u=0.18");
    await dialog.waitFor({state:"visible"});
    assert.equal(await page.evaluate(()=>MuseumReader.state().u),.18);
    await page.locator("#archive-roll-detail").click();
    await page.locator("#archive-viewer [data-share-position]").click();
    assert.equal(new URLSearchParams((await locationField.inputValue()).slice(1)).get("u"),"0.18");
    await page.locator("#position-share-close").click();
    await page.reload();await ready();
    assert.equal(await page.evaluate(()=>MuseumReader.state().u),.18);
    // Simulate the saved format shipped before station and placement IDs.
    const fresh=await context.newPage();
    await fresh.addInitScript(()=>{
      localStorage.setItem("walk-to-the-stele.museum.v1",JSON.stringify({
        v:1,layout:3,selection:{room:"tang",work:"yan",placement:"tang.0.0.yan"},
        cursors:{tang:1},visited:{tang:[0,1,999]},paused:false
      }));
    });
    await fresh.goto(pageURL);
    await fresh.waitForFunction(()=>window.museumNavigation && museum.roomId==="tang");
    const migrated=await fresh.evaluate(()=>{
      window.dispatchEvent(new Event("pagehide"));
      return JSON.parse(localStorage.getItem("walk-to-the-stele.museum.v1"));
    });
    const rear=await fresh.evaluate(()=>{const s=museumWorld.stations.tang.find(s=>s.id==="stele-back");return [s.x,s.z];});
    assert.deepEqual([migrated.pose.x,migrated.pose.z],rear);
    assert.equal(migrated.v,2);assert.equal(migrated.cursors.tang,"stele-back");
    assert.deepEqual(migrated.visited.tang,["stele-front","stele-back"]);
    assert.equal(migrated.selection.placement,"tang.stele-front.yan");
    assert.deepEqual(errors,[]);
    console.log("Passed offline photo focus, viewing pose, browser history, reload, exhibition entry, shared station, and legacy reader links.");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
