"use strict";

function createRenderer(canvas) {
  const gl = canvas.getContext("webgl", {antialias: true, alpha: false});
  if (!gl) throw new Error("当前浏览器无法开启 WebGL");
  function shader(kind, code) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec3 point; attribute vec2 uv; uniform mat4 view, projection;
    varying vec2 imageUV; varying float depth;
    void main() {
      vec4 location = view * vec4(point, 1.0);
      depth = max(-location.z, 0.0); imageUV = uv;
      gl_Position = projection * location;
    }`));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 imageUV; varying float depth;
        uniform sampler2D picture; uniform vec3 tint; uniform bool hasImage; uniform float opacity;
    uniform bool stoneSurface; uniform sampler2D stoneBump; uniform vec3 sideLight;
    uniform sampler2D scrollDetail; uniform vec2 detailRange;
    void main() {
      vec3 surface = hasImage ? texture2D(picture, imageUV).rgb * tint : tint;
      if (detailRange.y > detailRange.x && imageUV.x >= detailRange.x && imageUV.x <= detailRange.y) {
        vec2 tileUV = vec2((imageUV.x-detailRange.x)/(detailRange.y-detailRange.x), imageUV.y);
        surface = texture2D(scrollDetail,tileUV).rgb * tint;
      }
      if (stoneSurface) {
        vec2 texel = vec2(1.0 / 192.0, 1.0 / 228.0);
        float dx = texture2D(stoneBump, imageUV + vec2(texel.x, 0.0)).r -
          texture2D(stoneBump, imageUV - vec2(texel.x, 0.0)).r;
        float dy = texture2D(stoneBump, imageUV + vec2(0.0, texel.y)).r -
          texture2D(stoneBump, imageUV - vec2(0.0, texel.y)).r;
        vec3 normal = normalize(vec3(-dx * 7.4, dy * 6.8, 1.0));
        float lit = max(dot(normal, sideLight), 0.0);
        surface = pow(max(surface, vec3(0.0)), vec3(0.93)) * (0.52 + 0.96 * lit);
      }
      gl_FragColor = vec4(mix(surface, vec3(0.28, 0.245, 0.20), 0.25*smoothstep(7.0, 21.0, depth)), opacity);
    }`));
  gl.linkProgram(program);
  for(const stage of gl.getAttachedShaders(program)) gl.deleteShader(stage);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.13, 0.115, 0.09, 1);
  const variables = Object.fromEntries(
    ["view","projection","tint","hasImage","picture","opacity","stoneSurface","stoneBump","sideLight"].map(key => [key, gl.getUniformLocation(program,key)])
  );
  const uvLocation = gl.getAttribLocation(program, "uv");
  const pointLocation = gl.getAttribLocation(program, "point");

  gl.enableVertexAttribArray(uvLocation);
  gl.enableVertexAttribArray(pointLocation);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const stoneBump = gl.createTexture();
  function uploadStoneMap() {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, stoneBump);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, stoneFieldWidth, stoneFieldHeight,
      0, gl.LUMINANCE, gl.UNSIGNED_BYTE, stoneField);
    gl.activeTexture(gl.TEXTURE0);
  }
  uploadStoneMap();
  gl.uniform1i(variables.stoneBump, 1);
  const materialCache = MuseumAssets.createMaterialCache(gl, {
    redraw: () => render(),
    stone: photo => {
      if (deriveStoneField(photo)) {
        uploadStoneMap();
        refreshStoneRelief();
      }
    },
  });
  const detailRange = gl.getUniformLocation(program, "detailRange");
  gl.uniform1i(gl.getUniformLocation(program,"scrollDetail"),2);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,materialCache.placeholder);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(variables.picture, 0);

  // Geometry for an unchanged room stays on the GPU when a doorway changes the neighbour set.
  const rooms = new Map();
  const geometryBudget = 48 * 1024 * 1024;
  const defaultUV = [0,1,1,1,1,0,0,1,1,0,0,0];
  let frame = 0, geometryBytes = 0, disposed = false;
  let pictureObserver;
  const planes = Array.from({length:6}, () => new Float64Array(4));
  const clip = new Float64Array(16);

  function uploadRoom(group) {
    const count = group.faces.reduce((sum, face) => sum + face.vertices.length / 3, 0);
    const packed = new Float32Array(count * 5);
    const mesh = gl.createBuffer();
    const room = {mesh, source:group.faces, faces:[], moving:[], bytes:packed.byteLength, revision:-1, used:frame};
    let first = 0;
    for (const face of group.faces) {
      const vertices = face.vertices, uv = face.uvs || defaultUV, count = vertices.length / 3;
      let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
      for (let vertex = 0; vertex < count; vertex++) {
        const x=vertices[vertex*3],y=vertices[vertex*3+1],z=vertices[vertex*3+2];
        const offset=(first+vertex)*5;
        packed[offset]=x; packed[offset+1]=y; packed[offset+2]=z;
        packed[offset+3]=uv[vertex*2]; packed[offset+4]=uv[vertex*2+1];
        minX=Math.min(x,minX);minY=Math.min(y,minY);minZ=Math.min(z,minZ);
        maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);maxZ=Math.max(z,maxZ);
      }
      const drawable={...face,mesh,first,count, bounds:[minX,minY,minZ,maxX,maxY,maxZ]};
      room.faces.push(drawable);
      if (face.handscroll !== undefined) room.moving.push(drawable);
      first += count;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
    gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW);
    geometryBytes+=room.bytes;
    return room;
  }

  function discard(room) {
    gl.deleteBuffer(room.mesh);
    geometryBytes-=room.bytes;
  }

  function roomGeometry(group) {
    let room = rooms.get(group.id);
    if (!room || room.source !== group.faces) {
      if (room) discard(room);
      room=uploadRoom(group);
      rooms.set(group.id,room);
    }
    room.used=frame;
    if (room.moving.length && room.revision !== handscrollRevision) {
      gl.bindBuffer(gl.ARRAY_BUFFER,room.mesh);
      streamHandscroll(gl,room.moving);
      room.revision=handscrollRevision;
    }
    return room;
  }

  function updateFrustum(view,projection) {
    // Clip-space half-spaces expressed in the shared world coordinate system (also valid for XR eyes).
    for(let col=0;col<4;col++) for(let row=0;row<4;row++) {
      const i=col*4;
      clip[i+row]=projection[row]*view[i]+projection[row+4]*view[i+1]+
        projection[row+8]*view[i+2]+projection[row+12]*view[i+3];
    }
    for(let axis=0;axis<3;axis++) for(let col=0;col<4;col++) {
      const w=clip[col*4+3],v=clip[col*4+axis];
      planes[axis*2][col]=w+v;planes[axis*2+1][col]=w-v;
    }
  }

  function intersectsFrustum(face) {
    // The old movable roller may extend beyond the vertices at its initial position.
    if (face.handscroll !== undefined) return true;
    const box=face.bounds;
    for (const [a,b,c,d] of planes) {
      if (a*box[a>=0?3:0]+b*box[b>=0?4:1]+c*box[c>=0?5:2]+d < -0.0001) return false;
    }
    return true;
  }

  function draw(objects, view, projection) {
    if(disposed || gl.isContextLost()) return;
    frame++;
    gl.useProgram(program);
    gl.uniformMatrix4fv(variables.view, false, view);
    gl.uniformMatrix4fv(variables.projection, false, projection);
    gl.uniform3fv(variables.sideLight, stoneLightDirection());
    updateFrustum(view,projection);
    const opaque=[],translucent=[],warmPreviews=new Set();
    const eyeX = -(view[0]*view[12]+view[1]*view[13]+view[2]*view[14]);
    const eyeZ = -(view[8]*view[12]+view[9]*view[13]+view[10]*view[14]);
    for(const group of objects.roomGroups){
      for(const face of roomGeometry(group).faces){
        if(hiddenScrollPart(face))continue;
        if(intersectsFrustum(face)){
          (face.opacity<1?translucent:opaque).push(face);
        } else if(MuseumAssetIndex[face.image]?.preview &&
                  (face.center[0]-eyeX)**2+(face.center[2]-eyeZ)**2 < 9) {
          warmPreviews.add(face.image+"-preview");
        }
      }
    }
    if(geometryBytes>geometryBudget) {
      const oldest=[...rooms].sort((a,b)=>a[1].used-b[1].used);
      for(const [id,room] of oldest) {
        if(geometryBytes<=geometryBudget || room.used===frame)break;
        discard(room);rooms.delete(id);
      }
    }
    materialCache.begin(opaque,translucent,eyeX,eyeZ,warmPreviews);
    let activeDetail=false, boundMesh=null;
    gl.uniform2f(detailRange,0,0);
    function drawFace(face) {
      if(boundMesh!==face.mesh) {
        boundMesh=face.mesh;
        gl.bindBuffer(gl.ARRAY_BUFFER,boundMesh);
        gl.vertexAttribPointer(pointLocation,3,gl.FLOAT,false,20,0);
        gl.vertexAttribPointer(uvLocation,2,gl.FLOAT,false,20,12);
      }
      const {image} = face;
      const material = materialCache.forFace(face);
      const texture = material?.main;
      if (material?.detail) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D,material.detail);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform2f(detailRange,material.uv[0],material.uv[1]);
        activeDetail = true;
      } else if (activeDetail) {
        gl.uniform2f(detailRange,0,0);
        activeDetail = false;
      }
      gl.uniform3fv(variables.tint, face.tint);
      gl.uniform1f(variables.opacity, face.opacity);
      gl.uniform1i(variables.hasImage, Boolean(texture || MuseumAssetIndex[image]));
      gl.uniform1i(variables.stoneSurface, Boolean(face.relief));
      gl.bindTexture(gl.TEXTURE_2D,texture || materialCache.placeholder);
      gl.drawArrays(gl.TRIANGLES,face.first,face.count);
      if (pictureObserver && face.picturePlacement) pictureObserver(face,material?.key);
    }
    opaque.forEach(drawFace);
    const depth = ({center: [x,y,z]}) => view[2]*x+view[6]*y+view[10]*z;
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    translucent.sort((a,b) => depth(a)-depth(b)).forEach(drawFace);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function desktop(objects, camera) {
    if(disposed || gl.isContextLost())return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
    const lens = displayLens(canvas.clientWidth, canvas.clientHeight);
    const near = 0.04, far = Math.max(54, floorBounds.right-floorBounds.left, floorBounds.front-floorBounds.back);
    const projection = [lens.x,0,0,0, 0,lens.y,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*near*far/(near-far),0];
    const sy = Math.sin(camera.yaw), cy = Math.cos(camera.yaw);
    const sp = Math.sin(camera.pitch), cp = Math.cos(camera.pitch);
    const eye = [camera.x,camera.y,camera.z];
    const right = [cy,0,-sy], up = [sy*sp,cp,cy*sp], back = [sy*cp,-sp,cy*cp];
    const dot = (axis) => -axis.reduce((sum, value, index) => sum + value * eye[index], 0);
    const view = [
      right[0],up[0],back[0],0, right[1],up[1],back[1],0, right[2],up[2],back[2],0,
      dot(right),dot(up),dot(back),1,
    ];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    draw(objects, view, projection);
    if (museum) museum.project(view, projection);
    projectRubbingMark(view,projection);
    const nearby = inspection ? null : nearbyScroll();
    scrollOverhead.hidden = !nearby;
    if (nearby) {
      const label = "移到《" + nearby.title + "》正上方";
      if (scrollOverhead.textContent !== label) scrollOverhead.textContent = label;
    }
    positionHandscrollHandle(view, projection);
    museum?.projectGaze(view, projection);
  }

  function dispose() {
    disposed=true;
    materialCache.dispose();
    if (!gl.isContextLost()) {
      for(const room of rooms.values())discard(room);
      gl.deleteTexture(stoneBump);
      gl.deleteProgram(program);
    }
    rooms.clear();
  }
  return {gl, draw, desktop, dispose, observePictures(observer) { pictureObserver = observer; }};
}

// The WebGL objects belong to the context; visitor, guide and reading states remain in the app.
function installMuseumRenderer(canvas) {
  const lostMessage="展厅画面正在恢复，已保留当前站位。";
  let lost=false;
  for (const [key, source] of Object.entries(buildMuseumTextures())) MuseumAssets.registerSurface(key,source);

  function start(restoring) {
    try {
      renderer=createRenderer(canvas);
      lost=false;
      canvas.dataset.graphics="ready";
      if(message.textContent===lostMessage) notify("");
      if(restoring){
        render();
        if(walkPlan || held.size) animate();
      }
    } catch {
      canvas.dataset.graphics="unavailable";
      notify("当前浏览器无法显示第一视角场景，仍可浏览展品资料。");
    }
  }
  render=()=>{
    if(lost || !renderer || !camera || xrSession)return;
    museum.tick();
    renderer.desktop(museumWorld.sceneFor(camera.x,camera.z),camera);
  };
  canvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    lost=true;
    canvas.dataset.graphics="lost";
    window.museumLook?.exit();
    renderer?.dispose();
    held.clear();
    cancelAnimationFrame(animationFrame);
    animationFrame=0;lastFrame=0;
    if(xrSession)xrSession.end().catch(()=>{});
    notify(lostMessage);
  });
  canvas.addEventListener("webglcontextrestored",()=>start(true));
  new ResizeObserver(()=>{
    if(inspection?.phase==="viewing") setInspectionHeight(inspection.zoom);
    render();
  }).observe(canvas);
  start(false);
}
