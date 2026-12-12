"use strict";
// Usage: CHROME_PATH=/path/to/chrome npm run test:performance
// Local file:// with a fresh browser profile and no app texture cache per device.
// The OS disk cache is not flushed. Draw submission is observed before GPU presentation.
// Timings are observations, not machine-independent pass/fail thresholds.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const entry = pathToFileURL(path.resolve(process.argv[2] ||
  path.join(__dirname,"../../Walk_into_the_Calligraphy_Gallery.html"))).href;
const timeout = 120000;
const rounded = value => Math.round(value * 10) / 10;

function frameSummary(times) {
  const intervals = times.slice(1).map((time,i) => time - times[i]).sort((a,b) => a-b);
  assert.ok(intervals.length >= 12,"Insufficient animation frames for the phase");
  return {intervals:intervals.length, p95Ms:rounded(intervals[Math.ceil(.95*intervals.length)-1]),
    over50Ms:intervals.filter(ms=>ms>50).length, worstMs:rounded(intervals.at(-1))};
}

// Executed inside the gallery. The Tang doorway looks at the nearest mounted work,
// the front of the Yan Qinli stele. The artwork must actually be facing the camera.
function instrument() {
  const room = museumWorld.rooms.tang;
  const atDoor = pl => Math.hypot(pl.x-room.entry.x,pl.z-room.entry.z);
  const target = [...room.placements].sort((a,b)=>atDoor(a)-atDoor(b))[0];
  const key = target.display.image;
  const meter = window.entryMeter = {target:target.id, work:target.workId, key,
    hallResolution:MuseumAssets.stats(key).resolution, previewsInHall:performance.getEntriesByType("resource")
      .filter(r=>r.name.endsWith("/"+key+".js") || r.name.endsWith("/"+key+"-preview.js")).length,
    route:[museum.roomId], walkFrames:[]};
  meter.distance = () => Math.hypot(camera.x-target.x,camera.z-target.z);
  // 'Read' means a full-resolution front texture submitted within 3 m and close to
  // the viewing axis. Doorway previews and placeholder draws never satisfy it.
  renderer.observePictures((face,appliedKey) => {
    if (meter.started===undefined || meter.full!==undefined ||
        face.picturePlacement!==target.id || face.image!==key || museum.roomId!==room.id) return;
    const aim = direction(camera,...face.center);
    if (Math.abs(angleDelta(camera.yaw,aim.yaw))>.30 || Math.abs(camera.pitch-aim.pitch)>.30) return;
    const now=performance.now();
    meter.firstInView ??= now;
    if (appliedKey===key || appliedKey===key+"-preview") {
      if (meter.firstPicture===undefined) meter.firstLevel=appliedKey;
      meter.firstPicture ??= now;
    }
    const distance=meter.distance();
    if (distance>3) return;
    meter.near ??= now;
    if (appliedKey===key) {
      meter.full=now;
      meter.readMetres=distance;
    }
  });
  const transitions = new MutationObserver(() => {
    const id=document.body.dataset.room;
    if (id!==meter.route.at(-1)) meter.route.push(id);
    if (id===room.id) meter.crossed ??= performance.now();
  });
  transitions.observe(document.body,{attributes:true,attributeFilter:["data-room"]});
  const card=document.querySelector('[data-show="tang"]');
  card.addEventListener("click",() => {
    meter.started=performance.now();
    function walkingFrame(timestamp) {
      meter.walkFrames.push(timestamp);
      if (museum.roomId===room.id && !walkPlan && !museum.traveling) {
        meter.arrived=performance.now();
        transitions.disconnect();
      } else requestAnimationFrame(walkingFrame);
    }
    requestAnimationFrame(walkingFrame);
  },{once:true,capture:true});
  viewCanvas.addEventListener("keydown",e=>{
    if (e.key.toLowerCase()==="w") meter.approach ??= performance.now();
  },{once:true,capture:true});
}

// Drive the same look() handler used by mouse and touch. One half turn and
// back over 48 consecutive frames; this isolates rendering from WebDriver latency.
async function turn() {
  const frames=[];
  const startingYaw=camera.yaw;
  let sweep=0;
  for (let i=0;i<=48;i++) {
    frames.push(await new Promise(requestAnimationFrame));
    if (i===48) break;
    const before=camera.yaw;
    look(i<24?Math.PI/24:-Math.PI/24,0);
    sweep+=Math.abs(angleDelta(before,camera.yaw));
  }
  return {frames,sweep,returned:Math.abs(angleDelta(startingYaw,camera.yaw))<.001};
}

async function sample(mobile) {
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try {
    const context=await browser.newContext({offline:true,reducedMotion:"no-preference",
      viewport:mobile?{width:390,height:844}:{width:1152,height:720},deviceScaleFactor:mobile?3:1,
      isMobile:mobile,hasTouch:mobile});
    const page=await context.newPage(),errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    await page.goto(entry);
    await page.waitForFunction(()=>typeof museum!=="undefined" && museum?.roomId==="hall" && renderer.gl);
    const activate=locator=>mobile?locator.tap():locator.click();
    await activate(page.locator("#catalogue-toggle"));
    await page.evaluate(instrument);
    await activate(page.locator('[data-show="tang"]'));
    await page.waitForFunction(()=>entryMeter.arrived!==undefined,null,{timeout});
    await page.locator("#view").focus();
    await page.keyboard.down("w");
    try {
      await page.waitForFunction(()=>entryMeter.distance()<2.75,null,{timeout:20000});
    } finally {await page.keyboard.up("w");}
    await page.waitForFunction(()=>entryMeter.full!==undefined,null,{timeout:30000});
    const s=await page.evaluate(()=>{
      renderer.observePictures(null);
      const {distance,...data}=entryMeter;
      return {...data,dpr:devicePixelRatio,buffer:[viewCanvas.width,viewCanvas.height]};
    });
    const rapid=await page.evaluate(turn);
    assert.deepEqual(errors,[]);
    assert.equal(s.hallResolution,"absent","Target already resident before the visit");
    assert.equal(s.previewsInHall,0,"Target image pack requested before the visitor selected the exhibition");
    assert.equal(s.work,"yan","Update the reference walk if the nearest exhibit changes");
    assert.deepEqual(s.route,["hall","wing-dates","tang"],"The route must cross the physical doorway");
    assert.ok(s.firstPicture>=s.firstInView && s.full>=s.near && s.approach>=s.started && s.readMetres<=3);
    assert.ok(rapid.returned && rapid.sweep>6.28);
    const elapsed=(end,start)=>rounded(s[end]-s[start]);
    return {profile:mobile?"mobile viewport, emulated":"desktop",dpr:s.dpr,renderBuffer:s.buffer,
      work:"颜勤礼碑",route:s.route,firstTexture:s.firstLevel,readingDistanceMetres:rounded(s.readMetres),
      selectToCrossDoorMs:elapsed("crossed","started"),selectToEndOfGuidedWalkMs:elapsed("arrived","started"),
      selectToFirstPictureMs:elapsed("firstPicture","started"),inViewToFirstPictureMs:elapsed("firstPicture","firstInView"),
      guidedEndToApproachInputMs:elapsed("approach","arrived"),approachInputToReadingRangeMs:elapsed("near","approach"),
      readingRangeToFullDrawMs:elapsed("full","near"),selectToFullDrawMs:elapsed("full","started"),
      guidedWalk:frameSummary(s.walkFrames), turn:frameSummary(rapid.frames)};
  } finally {await browser.close();}
}

(async()=>{
  for (const mobile of [false,true]) console.log(JSON.stringify(await sample(mobile),null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
