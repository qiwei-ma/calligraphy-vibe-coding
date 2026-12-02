"use strict";
// CHROME_PATH points to a Chrome executable. Playwright supplies a private profile.
// Runs offline against file://; XR supplies tracked poses and controller events
// in place of hardware, while leaving the gallery's WebGL rendering intact.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const entry = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, "../../Walk_into_the_Calligraphy_Gallery.html"))).href;
const position = page => page.evaluate(() => ({x:camera.x,z:camera.z,yaw:camera.yaw,pitch:camera.pitch}));
const roomIs = (page, id) => page.waitForFunction(expected => museum.roomId === expected, id);
async function ready(page) {
  await page.goto(entry);
  await page.waitForFunction(() => typeof renderer !== "undefined" && !!renderer?.gl && typeof museumLook !== "undefined");
}
async function keyboard(page) {
  await page.keyboard.press("Tab");
  await page.locator("#view").focus();
  assert(await page.locator("#view").evaluate(el => el.matches(":focus-visible") &&
    getComputedStyle(el).outlineStyle !== "none" && parseFloat(getComputedStyle(el).outlineWidth) >= 1));
  const initial = await position(page);
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(p => Math.abs(camera.x-p.x) > .05 && Math.abs(camera.z-p.z) > .05, initial);
  await page.keyboard.up("ArrowRight"); await page.keyboard.up("ArrowUp");
  for (const [key,axis,sign] of [["q","yaw",1],["e","yaw",-1],["r","pitch",1],["f","pitch",-1]]) {
    const start = (await position(page))[axis];
    await page.keyboard.down(key);
    await page.waitForFunction(({axis,start,sign}) => (camera[axis]-start)*sign>.04,{axis,start,sign});
    await page.keyboard.up(key);
  }
  await page.locator("#plan-toggle").focus();
  await page.keyboard.press("Enter");
  assert(await page.locator("#museum-map").isVisible());
  await page.keyboard.press("Escape");
  assert(await page.locator("#museum-map").isHidden());
  assert(await page.locator("#plan-toggle").evaluate(el => el === document.activeElement));
  console.log("Keyboard: diagonal walk, four look directions, visible focus and map focus return.");
}

async function touch(page) {
  await page.locator("#catalogue-toggle").tap();
  const card = page.locator('#show-list [data-show="song"]');
  await card.scrollIntoViewIfNeeded();
  assert(await card.locator("strong").isVisible());
  assert(await card.locator(".show-theme").isVisible());
  assert(await card.locator("small").isVisible());
  const visible = await card.innerText();
  const expected = await page.evaluate(() => {
    const show = MuseumCatalog.shows.find(s => s.id === "song");
    const first = museumWorld.stations.song[0].placements[0].workId;
    return [show.title, show.theme, "首件《"+exhibits.find(w=>w.id===first).title+"》"];
  });
  for (const text of expected) assert(visible.includes(text),text);
  await card.tap();
  await roomIs(page,"song");
  const start = await position(page);
  const [walk,look] = await page.evaluate(() => {
    const box = document.querySelector('[data-walk="d"]').getBoundingClientRect();
    const center = {x:box.x+box.width/2, y:box.y+box.height/2, id:1};
    if(!document.elementFromPoint(center.x,center.y)?.closest('[data-walk="d"]')) throw Error("Walking button obscured");
    for(let y=innerHeight*.42; y<innerHeight*.72; y+=20){
      for(let x=innerWidth*.32; x<innerWidth*.70; x+=20){
        if(document.elementFromPoint(x,y)===viewCanvas && document.elementFromPoint(x+30,y+10)===viewCanvas)
          return [center,{x,y,id:2}];
      }
    }
    throw Error("No exposed museum canvas for second finger");
  });
  const cdp = await page.context().newCDPSession(page);
  const fingers = (type,touchPoints) => cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  try {
    await fingers("touchStart",[walk]); await fingers("touchStart",[walk,look]);
    await page.waitForFunction(() => held.size===1 && pointer!==null);
    await fingers("touchMove",[walk,{...look,x:look.x+30,y:look.y+10}]);
    await page.waitForFunction(p=>Math.abs(camera.yaw-p.yaw)>.05 && Math.hypot(camera.x-p.x,camera.z-p.z)>.04,start);
    await fingers("touchEnd",[]);
    await page.waitForFunction(() => held.size===0 && pointer===null);
  } finally { await cdp.detach(); }
  console.log("Mobile 390×844: visible exhibit theme, representative work, direct entry and simultaneous two-finger walking/turning.");
}

// Minimal WebXR boundary double: the app still creates its real shaders,
// image, menu and draw calls. Offset spaces use real matrix multiplication.
function installXRDevice() {
  const makeTransform = matrix => ({
    get matrix(){return matrix.toFloat32Array();},
    get position(){return {x:matrix.m41, y:matrix.m42, z:matrix.m43};},
    get inverse(){return makeTransform(matrix.inverse());}
  });
  const override = (owner,key,value) => Object.defineProperty(owner,key,{configurable:true,value});
  override(window, "XRRigidTransform", class {
    constructor(p={},q={y:0,w:1}) {
      return makeTransform(new DOMMatrix().translate(p.x || 0,p.y || 0,p.z || 0).rotateAxisAngle(0,1,0,2*Math.atan2(q.y,q.w)*180/Math.PI));
    }
  });
  class Space {
    constructor(base=new DOMMatrix()){this.base=base;}
    getOffsetReferenceSpace(t){return new Space(this.base.multiply(new DOMMatrix(t.matrix)));}
  }
  const controls=window.controlProbe={session:null,menuFrames:0,menuText:[],renderedColor:null};
  const ctx2d=CanvasRenderingContext2D.prototype, fillText=ctx2d.fillText;
  ctx2d.fillText=function(value,...args){
    if(this.canvas.width===1024 && this.canvas.height===512) controls.menuText.push(value);
    return fillText.call(this,value,...args);
  };
  const glProto=WebGLRenderingContext.prototype, draw=glProto.drawArrays;
  glProto.drawArrays=function(mode,first,count){
    const result=draw.call(this,mode,first,count);
    if(controls.session && mode===this.TRIANGLE_STRIP && count===4 && this.getParameter(this.ACTIVE_TEXTURE)===this.TEXTURE3){
      controls.menuFrames++;
      const pixel=new Uint8Array(4);
      controls.renderedColor=[];
      for(const x of [.26,.35,.52,.72])for(const y of [.39,.47,.57]){
        this.readPixels(Math.round(this.drawingBufferWidth*x),Math.round(this.drawingBufferHeight*y),1,1,this.RGBA,this.UNSIGNED_BYTE,pixel);
        controls.renderedColor.push([...pixel]);
      }
    }
    return result;
  };
  override(glProto,"makeXRCompatible",async()=>{});
  override(window,"XRWebGLLayer",class {
    constructor(session,gl){this.gl=gl;this.framebuffer=null;}
    getViewport(){return {x:0,y:0,width:this.gl.drawingBufferWidth,height:this.gl.drawingBufferHeight};}
  });
  const right={handedness:"right"},left={handedness:"left"};
  class Session extends EventTarget {
    async requestReferenceSpace(type){if(type!=="local-floor")throw Error("Unexpected space");return new Space();}
    updateRenderState(state){this.renderState=state;}
    requestAnimationFrame(callback){this.frame=callback;return 1;}
    step(){
      if(!this.frame) throw Error("Session requested no frame");
      const callback=this.frame;this.frame=null;
      callback(performance.now(),{session:this,getViewerPose:space=>{
        const model=space.base.inverse().translate(0,1.65,0);
        const projectionMatrix=new Float32Array([1.5,0,0,0,0,1.7,0,0,0,0,-1.002,-1,0,0,-.2,0]);
        return {transform:makeTransform(model), views:[-.03,.03].map(dx=>({
          transform:makeTransform(model.translate(dx,0,0)), projectionMatrix
        }))};
      }});
    }
    press(kind,phase,hand){
      const ev=new Event(kind+phase);ev.inputSource=hand==="left"?left:right;this.dispatchEvent(ev);
    }
    async end(){this.dispatchEvent(new Event("end"));controls.session=null;}
  }
  override(navigator,"xr",{isSessionSupported:async kind=>kind==="immersive-vr",requestSession:async()=>{
    controls.session=new Session();return controls.session;
  }});
}

async function headset(page) {
  await page.locator("#menu-toggle").click();
  await page.locator("#xr").click();
  await page.waitForFunction(() => !!window.controlProbe.session?.frame);
  const frame = () => page.evaluate(() => controlProbe.session.step());
  async function press(kind,long=false,hand="right") {
    await page.evaluate(({kind,hand})=>controlProbe.session.press(kind,"start",hand),{kind,hand});
    if(long) await new Promise(r=>setTimeout(r,600));
    await page.evaluate(({kind,hand})=>controlProbe.session.press(kind,"",hand),{kind,hand});
    await frame();
  }
  async function enterExhibition(id) {
    const index=await page.evaluate(id=>MuseumCatalog.shows.filter(s=>s.group==="年代").findIndex(s=>s.id===id),id);
    await press("select");
    for(let i=0;i<index;i++)await press("squeeze");
    await press("select");
    await roomIs(page,id);
  }
  await frame();
  const drawn=await page.evaluate(()=>({
    frames:controlProbe.menuFrames,color:controlProbe.renderedColor,
    text:controlProbe.menuText.includes("按年代选展"),error:renderer.gl.getError()
  }));
  assert(drawn.frames>=2 && drawn.text,"Both eyes drew the catalogue menu");
  assert(drawn.color && drawn.color.some(p=>Math.abs(p[0]-250)<12 && Math.abs(p[1]-247)<12 && Math.abs(p[2]-236)<12),"Opaque light menu pixels on the real WebGL framebuffer: "+drawn.color);
  assert.equal(drawn.error,0);
  await enterExhibition("tang");
  await press("select",true); await enterExhibition("song");
  await press("squeeze",true);
  await press("squeeze",false,"left"); await press("squeeze",false,"left"); // continue → hall
  await press("select"); await roomIs(page,"hall");
  await page.evaluate(()=>controlProbe.session.end());
  const desktop=await page.evaluate(()=>{
    render();const gl=renderer.gl;
    return {ended:!xrSession, frame:gl.getParameter(gl.FRAMEBUFFER_BINDING)===null,
      button:!xrButton.disabled,error:gl.getError()};
  });
  assert.deepEqual(desktop,{ended:true,frame:true,button:true,error:0});
  console.log("Simulated WebXR: visible stereo GL menu; controller hall → Tang → Song → hall; desktop framebuffer restored.");
}

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try {
    for(const target of ["keyboard","touch","headset"]){
      const mobile=target==="touch";
      const context=await browser.newContext({offline:true, viewport:mobile?{width:390,height:844}:{width:860,height:620},
        deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile, reducedMotion:"reduce"});
      try{
        if(target==="headset")await context.addInitScript(installXRDevice);
        const page=await context.newPage(),errors=[];
        page.on("pageerror",e=>errors.push(e.message));
        await ready(page);
        await ({keyboard,touch,headset})[target](page);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
