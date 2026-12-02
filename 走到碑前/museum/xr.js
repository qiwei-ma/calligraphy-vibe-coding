"use strict";

// The local-floor origin describes the headset's real floor space. Offsetting
// it by the inverse transform places the tracked user at the selected exhibit.
let xrPhysicalHead = null, xrMenu = null;
function relocateXR(target) {
  camera = {...target};
  const matrix = xrPhysicalHead?.matrix;
  const head = xrPhysicalHead?.position || {x:0,z:0};
  const yaw = target.yaw - (matrix ? Math.atan2(matrix[8], matrix[10]) : 0);
  const cosine = Math.cos(yaw), sine = Math.sin(yaw);
  const origin = new XRRigidTransform({
    x: target.x - cosine*head.x - sine*head.z,
    y: 0, z: target.z + sine*head.x - cosine*head.z
  }, {x:0, y:Math.sin(yaw/2), z:0, w:Math.cos(yaw/2)});
  xrSpace = xrFloor.getOffsetReferenceSpace(origin.inverse);
}

function createXRMenu(gl, shows, enter) {
  const page = document.createElement("canvas");
  page.width = 1024; page.height = 512;
  const ink = page.getContext("2d");
  const shader = (type, source) => {
    const obj = gl.createShader(type);
    gl.shaderSource(obj,source); gl.compileShader(obj);
    return obj;
  };
  const program = gl.createProgram();
  const vertex = shader(gl.VERTEX_SHADER,
    'attribute vec2 corner; uniform mat4 projection,eye,head; varying vec2 uv; void main(){uv=vec2(corner.x,1.-corner.y)*.5+vec2(.5,0.); gl_Position=projection*eye*head*vec4(corner.x*.60,corner.y*.30,-1.28,1.);}');
  const fragment = shader(gl.FRAGMENT_SHADER,
    'precision mediump float; varying vec2 uv; uniform sampler2D panel; void main(){gl_FragColor=texture2D(panel,uv);}');
  gl.attachShader(program,vertex); gl.attachShader(program,fragment); gl.linkProgram(program);
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program); throw Error("头显菜单着色器不可用");
  }
  const corner = gl.getAttribLocation(program,"corner");
  const uniforms = Object.fromEntries(["projection","eye","head","panel"].map(k=>[k,gl.getUniformLocation(program,k)]));
  const buffer = gl.createBuffer(), texture = gl.createTexture();
  const previousBuffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,previousBuffer);
  let group = "", index = 0, opened = true, dirty = true;
  const groups = [...new Set(shows.map(s=>s.group))];
  const options = () => group
    ? [...shows.filter(s=>s.group===group).map(s=>({label:s.title,id:s.id})), {label:"返回展览分类",back:true}, {label:"返回总大厅",id:"hall"}]
    : [...groups.map(g=>({label:"按"+g+"选展",group:g})), {label:"返回总大厅",id:"hall"}, {label:"继续参观",close:true}];

  function paint() {
    const list = options(), current = list[index];
    ink.fillStyle="#faf7ec"; ink.fillRect(0,0,page.width,page.height);
    ink.fillStyle="#873e31"; ink.fillRect(48,56,6,47);
    ink.textAlign="left"; ink.fillStyle="#30463e"; ink.font="36px sans-serif";
    ink.fillText(group?group+"展":"走到碑前 · 选展",75,93);
    ink.textAlign="right"; ink.font="27px sans-serif"; ink.fillText((index+1)+" / "+list.length,955,92);
    ink.textAlign="center"; ink.font="bold 58px serif"; ink.fillText(current.label,512,229,910);
    ink.font="26px sans-serif"; ink.fillStyle="#52635c";
    ink.fillText("下一项　"+list[(index+1)%list.length].label,512,297,920);
    ink.fillStyle="#d4dace"; ink.fillRect(65,350,894,2);
    ink.font="30px sans-serif"; ink.fillStyle="#30463e";
    ink.fillText("短握切换　·　短扣扳机选定",512,412);
    ink.font="24px sans-serif"; ink.fillText("只有扳机时，长按切换选项",512,463);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page);
    dirty=false;
  }
  function draw(view,head) {
    if (!opened) return;
    gl.useProgram(program); gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    if (dirty) paint();
    gl.uniform1i(uniforms.panel,3);
    gl.uniformMatrix4fv(uniforms.eye,false,view.transform.inverse.matrix);
    gl.uniformMatrix4fv(uniforms.head,false,head.matrix);
    gl.uniformMatrix4fv(uniforms.projection,false,view.projectionMatrix);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0);
  }
  function activate(action, long, hand) {
    if (!opened) {
      if (long) { opened=true;group="";index=0;dirty=true; }
      else if(action==="squeeze") museum.nextWork();
      else if(selected?.placementId && selected.stops.length) goTo((station+1)%selected.stops.length);
      return;
    }
    const list=options();
    if (long || action==="squeeze") {
      const step = action==="squeeze" && hand==="left" ? -1 : 1;
      index=(index+step+list.length)%list.length;
    } else {
      const chosen=list[index];
      if (chosen.group || chosen.back) {group=chosen.group || "";index=0;}
      else {opened=false;if(chosen.id)enter(chosen.id);}
    }
    dirty=true;
  }
  return {draw,activate,dispose(){
    gl.deleteTexture(texture); gl.deleteBuffer(buffer); gl.deleteProgram(program);
  }};
}

if (navigator.xr && renderer) {
  navigator.xr.isSessionSupported("immersive-vr").then(yes=>{xrButton.hidden=!yes;}).catch(()=>{});
  xrButton.addEventListener("click",async()=>{
    if (xrSession || xrButton.disabled) return;
    xrButton.disabled=true;
    let session;
    try {
      session=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]});
      xrSession=session;
      MuseumHUD.close(false); window.museumLook?.exit(); museum.interrupt();
      const start=currentGround();
      if (inspection) {inspection=null;groundAnchor=null;walkPlan=null;inspectionUI();}
      const gl=renderer.gl;
      session.addEventListener("end",()=>{
        xrMenu?.dispose(); xrMenu=null; xrPhysicalHead=null;
        xrSpace=xrFloor=xrLayer=xrSession=null;
        xrButton.disabled=false;
        if(!gl.isContextLost())gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        if (renderer) render();
      },{once:true});
      await gl.makeXRCompatible();
      if(xrSession!==session)return;
      xrLayer=new XRWebGLLayer(session,gl);
      session.updateRenderState({baseLayer:xrLayer});
      const floor=await session.requestReferenceSpace("local-floor");
      if(xrSession!==session)return;
      xrFloor=floor;
      xrMenu=createXRMenu(gl,MuseumCatalog.shows,id=>museum.visit(id));
      const presses=new Map();
      for(const type of ["select","squeeze"]){
        session.addEventListener(type+"start",e=>{
          if(!presses.has(e.inputSource))presses.set(e.inputSource,{});
          presses.get(e.inputSource)[type]=performance.now();
        });
        session.addEventListener(type,e=>{
          const times=presses.get(e.inputSource), began=times?.[type];
          xrMenu?.activate(type,began!==undefined && performance.now()-began>=550,e.inputSource.handedness);
          if(times)delete times[type];
        });
      }
      let first=true;
      function xrFrame(time,frame) {
        if(xrSession!==session)return;
        session.requestAnimationFrame(xrFrame);
        xrPhysicalHead=frame.getViewerPose(xrFloor)?.transform;
        if(!xrPhysicalHead)return;
        if(first){relocateXR(start);first=false;}
        const pose=frame.getViewerPose(xrSpace);
        if(!pose)return;
        const {x,z}=pose.transform.position, matrix=pose.transform.matrix;
        if(atFloor(x,z)){camera.x=x;camera.z=z;}
        camera.yaw=Math.atan2(matrix[8],matrix[10]);
        gl.bindFramebuffer(gl.FRAMEBUFFER,xrLayer.framebuffer);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        const scene=museumWorld.sceneFor(camera.x,camera.z);
        for(const view of pose.views){
          const rect=xrLayer.getViewport(view);
          gl.viewport(rect.x,rect.y,rect.width,rect.height);
          renderer.draw(scene,view.transform.inverse.matrix,view.projectionMatrix);
          xrMenu.draw(view,pose.transform);
        }
      }
      session.requestAnimationFrame(xrFrame);
    } catch {
      if (session && xrSession===session) await session.end().catch(()=>{});
      xrButton.disabled=false;
      notify("头显模式启动失败，可继续使用浏览器游览。");
    }
  });
}
