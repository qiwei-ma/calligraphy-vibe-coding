"use strict";

// Work on the same opaque triangles the renderer draws. The ray may hit the
// opposite face of a stele, a sloping album leaf or any part of an unrolled scroll.
window.MuseumGaze = function MuseumGaze(world, {change, redraw}) {
  const dwell = 1350, near = .04;
  const rooms = new WeakMap();
  let anchor, target, since = 0, visible = null, timer = 0;

  function cancelTimer() {
    clearTimeout(timer);
    timer = 0;
  }
  function hide() {
    const showing=Boolean(visible);
    visible = null;
    if (showing) change(null);
  }
  function reset() {
    cancelTimer(); hide();
    target = anchor = null;
  }
  function wakeAfter(ms) {
    if (!timer) timer = setTimeout(() => {timer = 0; redraw();}, Math.max(1, Math.ceil(ms)));
  }
  function bounds(vertices, start, end) {
    const lo = [Infinity,Infinity,Infinity], hi = [-Infinity,-Infinity,-Infinity];
    for (let i=start; i<end; i+=3) for (let a=0; a<3; a++) {
      lo[a]=Math.min(lo[a],vertices[i+a]);
      hi[a]=Math.max(hi[a],vertices[i+a]);
    }
    return {lo,hi};
  }
  function roomIndex(room) {
    const faces = world.facesFor(room.id);
    if (rooms.has(faces)) return rooms.get(faces);
    const obstructions=[], pictures=[], byPlacement=new Map();
    const ids = new Map(room.placements.map(p=>[p.id,p]));
    for (const face of faces) {
      if (face.opacity!==1 || face.handscroll!==undefined && face.handscroll!=="paper") continue;
      const p = ids.get(face.picturePlacement);
      const picture = p && face.artworkPart!=="instance-stone-edge";
      const vertices = face.vertices;
      if (picture) {
        const surface={p,face,box:bounds(vertices,0,vertices.length)};
        if (!byPlacement.has(p)) byPlacement.set(p,[]);
        byPlacement.get(p).push(surface); pictures.push(surface);
      } else {
        // Room walls and mounts are batched by material. Keep their separate
        // small bounding boxes so we only intersect triangles on the sightline.
        for (let start=0; start<vertices.length; start+=18) {
          const end=Math.min(start+18,vertices.length);
          obstructions.push({vertices,start,end,box:bounds(vertices,start,end)});
        }
      }
    }
    // A two-sheet rubbing hangs as one work. Its normal viewing position can
    // aim exactly into the narrow joint between its papers.
    for (const [p,surfaces] of byPlacement) {
      if (!(p.display.panels?.length>1)) continue;
      for (let i=1;i<surfaces.length;i++) {
        const a=surfaces[i-1].face.vertices, b=surfaces[i].face.vertices;
        const low=Math.max(a[4],b[1]), high=Math.min(a[7],b[16]);
        if (low>=high || Math.hypot(a[3]-b[0],a[5]-b[2])>.125) continue;
        const nx=p.normal*Math.sin(p.angle)*.018, nz=p.normal*Math.cos(p.angle)*.018;
        const left=[a[3]+nx,low,a[5]+nz],right=[b[0]+nx,low,b[2]+nz];
        const topLeft=[left[0],high,left[2]],topRight=[right[0],high,right[2]];
        const vertices=[...left,...right,...topRight,...left,...topRight,...topLeft];
        pictures.push({p,face:{vertices},box:bounds(vertices,0,vertices.length)});
      }
    }
    const index={pictures,byPlacement,obstructions};
    rooms.set(faces,index);
    return index;
  }
  function crosses(box,eye,ray,limit) {
    let entry=near, exit=limit;
    for (let a=0;a<3;a++) {
      if (Math.abs(ray[a])<1e-9) {
        if (eye[a]<box.lo[a]-1e-7 || eye[a]>box.hi[a]+1e-7) return false;
      } else {
        const t1=(box.lo[a]-eye[a])/ray[a],t2=(box.hi[a]-eye[a])/ray[a];
        entry=Math.max(entry,Math.min(t1,t2)); exit=Math.min(exit,Math.max(t1,t2));
        if (exit+1e-7<entry) return false;
      }
    }
    return true;
  }
  // Möller–Trumbore intersection; front-facing writing is selectable, while
  // the backs of opaque architectural surfaces also block sight.
  function intersect(v,start,end,eye,ray,limit,frontOnly) {
    let hit=Infinity;
    const [dx,dy,dz]=ray;
    for (let i=start;i<end;i+=9) {
      const e1x=v[i+3]-v[i],e1y=v[i+4]-v[i+1],e1z=v[i+5]-v[i+2];
      const e2x=v[i+6]-v[i],e2y=v[i+7]-v[i+1],e2z=v[i+8]-v[i+2];
      const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x;
      const det=e1x*hx+e1y*hy+e1z*hz;
      if (frontOnly ? det<1e-9 : Math.abs(det)<1e-9) continue;
      const sx=eye[0]-v[i],sy=eye[1]-v[i+1],sz=eye[2]-v[i+2];
      const u=(sx*hx+sy*hy+sz*hz)/det;
      if (u<-.000001 || u>1.000001) continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x;
      const t2=(dx*qx+dy*qy+dz*qz)/det;
      if (t2<-.000001 || u+t2>1.000001) continue;
      const t=(e2x*qx+e2y*qy+e2z*qz)/det;
      if (t>near && t<limit && t<hit) hit=t;
    }
    return hit;
  }
  function paper(surface) {
    const {face}=surface;
    if (face.handscroll==="paper" && typeof handscrollLayout==="function") {
      const layout=handscrollLayout(face.mount);
      if (layout.visible<1) return MuseumRooms.scrollPaper(face.mount,layout).vertices;
    }
    return face.vertices;
  }
  function hitPicture(index,eye,ray) {
    let picked=null, distance=Infinity;
    for (const s of index.pictures) {
      const limit=Math.min(distance, s.p.kind==="stele"||s.p.kind==="rock" ? 5.5 : 4);
      if (!crosses(s.box,eye,ray,limit)) continue;
      const v=paper(s);
      const t=intersect(v,0,v.length,eye,ray,limit,true);
      if (t<distance) {picked=s.p;distance=t;}
    }
    if (!picked) return null;
    const limit=distance-.0003;
    for (const part of index.obstructions) {
      if (crosses(part.box,eye,ray,limit) && intersect(part.vertices,part.start,part.end,eye,ray,limit,false)<Infinity) return null;
    }
    return {placement:picked,distance};
  }
  function projectedRect(surfaces,view,proj,w,h) {
    let left=w,top=h,right=0,bottom=0;
    function include(pt) {
      const x=(1+proj[0]*pt[0]/pt[2])*w/2,y=(1-proj[5]*pt[1]/pt[2])*h/2;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    for (const s of surfaces) {
      let vertices,edges;
      if (s.face.vertices.length===18) {
        const v=paper(s);
        vertices=[0,3,6,15].map(i=>v.slice(i,i+3)); edges=[[0,1],[1,2],[2,3],[3,0]];
      } else {
        // Conservatively enclose the irregular relief, without reprojecting its mesh.
        const {lo,hi}=s.box;
        vertices=Array.from({length:8},(_,i)=>[i&1?hi[0]:lo[0],i&2?hi[1]:lo[1],i&4?hi[2]:lo[2]]);
        edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
      }
      const points=vertices.map(([x,y,z])=>[view[0]*x+view[4]*y+view[8]*z+view[12],
        view[1]*x+view[5]*y+view[9]*z+view[13],-(view[2]*x+view[6]*y+view[10]*z+view[14])]);
      for (const pt of points) if (pt[2]>=near) include(pt);
      for (const [i,j] of edges) {
        const a=points[i],b=points[j];
        if ((a[2]>=near)===(b[2]>=near)) continue;
        const t=(near-a[2])/(b[2]-a[2]);
        include([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),near]);
      }
    }
    return {left:Math.max(0,left),top:Math.max(0,top),right:Math.min(w,right),bottom:Math.min(h,bottom)};
  }
  function update(roomId,camera,view,projection,width,height,blocked=false) {
    const room=world.rooms[roomId];
    if (blocked || document.hidden || !room?.placements.length || !width || !height) {reset();return;}
    const index=roomIndex(room),eye=[camera.x,camera.y,camera.z];
    const forward=[-view[2],-view[6],-view[10]];
    let hit=hitPicture(index,eye,forward);
    // A two-pixel tolerance helps aim at a thin scroll or a small seal.
    if (!hit) for (const [x,y] of [[2,0],[-2,0],[0,2],[0,-2]]) {
      const dx=2*x/(width*projection[0]),dy=2*y/(height*projection[5]);
      const ray=forward.map((v,i)=>v+dx*view[i*4]+dy*view[1+i*4]);
      hit=hitPicture(index,eye,ray);
      if (hit) break;
    }
    if (!hit) {reset();return;}
    const now=performance.now();
    const angleThreshold=visible ? .075 : .025;
    const moved=!anchor || Math.hypot(camera.x-anchor.x,camera.y-anchor.y,camera.z-anchor.z)>.065 ||
      Math.abs(Math.atan2(Math.sin(camera.yaw-anchor.yaw),Math.cos(camera.yaw-anchor.yaw)))>angleThreshold ||
      Math.abs(camera.pitch-anchor.pitch)>angleThreshold;
    if (target!==hit.placement || moved) {
      cancelTimer();hide();target=hit.placement;anchor={...camera};since=now;
    }
    if (now-since<dwell) {wakeAfter(dwell-(now-since));return;}
    cancelTimer();
    visible=target;
    change({...hit,rect:projectedRect(index.byPlacement.get(target),view,projection,width,height)});
  }
  return {update,reset};
};
