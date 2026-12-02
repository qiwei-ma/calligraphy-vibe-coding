// Usage: CHROME_PATH=/path/to/chrome node test-render.cjs [gallery.html] [--measure-only]
// Requires Playwright. Chrome runs in a disposable headless profile with software WebGL.
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

async function measure(page) {
  return page.evaluate(async () => {
    const tang = museumWorld.rooms.tang;
    const door = tang.doors[0];
    const centerX = (tang.bounds.left + tang.bounds.right) / 2;
    const centerZ = (tang.bounds.back + tang.bounds.front) / 2;
    const doorFacesZ = Math.min(Math.abs(tang.bounds.front-door.z), Math.abs(tang.bounds.back-door.z)) <
      Math.min(Math.abs(tang.bounds.left-door.x), Math.abs(tang.bounds.right-door.x));
    const dx = doorFacesZ ? 0 : Math.sign(centerX-door.x);
    const dz = doorFacesZ ? Math.sign(centerZ-door.z) : 0;
    const table = museumWorld.placements.find(p => p.workId === "hanshan-pang" && p.scroll?.fixed).scroll;
    const steps = 12;
    const views = {
      doorway: i => ({x:door.x+dx*(i/steps-.5)*6, z:door.z+dz*(i/steps-.5)*6, y:1.65, yaw:Math.atan2(-dx,-dz), pitch:-.06}),
      turn: i => ({...stopPose(tang.entry), yaw:stopPose(tang.entry).yaw+i*Math.PI/steps}),
      scroll: i => ({x:table.x+table.length*(.4-.8*i/steps), z:table.z+.65, y:1.6, yaw:0, pitch:-.65})
    };
    const median = values => values.sort((a,b) => a-b)[Math.floor(values.length/2)];
    const results = {};
    for (const [name,pose] of Object.entries(views)) {
      for (let i=0; i<=steps; i+=2) {
        camera=pose(i); render();
        await new Promise(requestAnimationFrame);
      }
      // Warm the adjacent room VBOs and let queued offline image callbacks settle.
      await new Promise(resolve => setTimeout(resolve,600));
      let calls=0, bytes=0, previousTime;
      const cpu=[], intervals=[];
      for (let i=0; i<=steps; i++) {
        const now=await new Promise(requestAnimationFrame);
        if(previousTime!==undefined) intervals.push(now-previousTime);
        previousTime=now;
        camera=pose(i);
        const beforeCalls=renderMeter.calls, beforeBytes=renderMeter.bytes, start=performance.now();
        render();
        cpu.push(performance.now()-start);
        calls+=renderMeter.calls-beforeCalls;
        bytes+=renderMeter.bytes-beforeBytes;
      }
      results[name]={meanDraws:Math.round(calls/cpu.length), uploadedBytes:bytes,
        medianSubmitMs:Number(median(cpu).toFixed(2)), medianFrameMs:Number(median(intervals).toFixed(2))};
    }
    return results;
  });
}

async function verifyRestore(page) {
  // Use the app's event flow at a real display. The notes, route, position and inspection
  // should survive two losses, and only the replacement material cache may remain subscribed.
  await page.goto(page.url().split("#")[0]+"#work=hanshan-pang");
  await page.waitForFunction(() => selected?.id==="hanshan-pang" && !walkPlan);
  await page.evaluate(() => {
    window.originalListenerCount=renderMeter.retryListeners.size;
    window.restoreProbe=renderer.gl.getExtension("WEBGL_lose_context");
    if(!restoreProbe) throw Error("WEBGL_lose_context unavailable");
  });
  for(let cycle=0; cycle<2; cycle++) {
    const pose=await page.evaluate(() => ({...camera, station, placement:selected.placementId}));
    await page.evaluate(() => restoreProbe.loseContext());
    await page.waitForFunction(() => renderer.gl.isContextLost() && renderMeter.retryListeners.size===originalListenerCount-1);
    await page.evaluate(() => restoreProbe.restoreContext());
    await page.waitForFunction(() => !renderer.gl.isContextLost() && renderMeter.retryListeners.size===originalListenerCount &&
      MuseumAssets.stats().textures>0);
    const restored=await page.evaluate(() => {
      const before=renderMeter.calls;
      render();
      const gl=renderer.gl, pixels=new Uint8Array(4);
      const colors=new Set();
      for(let y=1;y<=4;y++)for(let x=1;x<=4;x++){
        gl.readPixels(Math.floor(x*gl.drawingBufferWidth/5),Math.floor(y*gl.drawingBufferHeight/5),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        colors.add(pixels.slice(0,3).join(","));
      }
      window.restoreProbe=gl.getExtension("WEBGL_lose_context");
      return {pose:{...camera, station, placement:selected.placementId}, draws:renderMeter.calls-before, colors:colors.size,
        error:gl.getError()};
    });
    assert.deepEqual(restored.pose,pose,"Camera or selected observation point changed after GPU reset");
    assert.ok(restored.draws>0 && restored.colors>1,"Scene did not visibly return");
    assert.equal(restored.error,0,"Invalid WebGL state after restoration");
  }
}

async function main() {
  const entry=process.argv.slice(2).find(a=>!a.startsWith("--")) ||
    path.resolve(__dirname,"../../Walk_into_the_Calligraphy_Gallery.html");
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try {
    for (const mobile of [false,true]) {
      const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1152,height:720},
        deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile, reducedMotion:"reduce",offline:true});
      const page=await context.newPage();
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      await page.addInitScript(() => {
        const meter=window.renderMeter={calls:0,bytes:0,retryListeners:new Set()};
        const proto=WebGLRenderingContext.prototype;
        const draw=proto.drawArrays, upload=proto.bufferData;
        proto.drawArrays=function(...args){meter.calls++;return draw.apply(this,args);};
        proto.bufferData=function(...args){meter.bytes+=args[1].byteLength??args[1];return upload.apply(this,args);};
        const add=window.addEventListener, remove=window.removeEventListener;
        window.addEventListener=function(name,handler,...options){
          if(name==="museum-retry-images")meter.retryListeners.add(handler);
          return add.call(this,name,handler,...options);
        };
        window.removeEventListener=function(name,handler,...options){
          if(name==="museum-retry-images")meter.retryListeners.delete(handler);
          return remove.call(this,name,handler,...options);
        };
      });
      await page.goto(pathToFileURL(path.resolve(entry)).href);
      await page.waitForFunction(() => typeof renderer!=="undefined" && renderer?.gl);
      const result=await measure(page);
      console.log(JSON.stringify({viewport:mobile?"mobile-emulated":"desktop",result}));
      if(!process.argv.includes("--measure-only")){
        for(const r of Object.values(result))assert.equal(r.uploadedBytes,0,"Warm geometry unexpectedly re-uploaded");
        await verifyRestore(page);
        console.log("已连续两次恢复 WebGL，上下文、实际画面、作品、站位与监听器数量均已核对。");
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
  } finally {await browser.close();}
}

main().catch(error => {console.error(error);process.exitCode=1;});
