"use strict";

// The plan uses the same X/Z metres as the first-person scene.
window.MuseumMinimap = function createMinimap(world, works) {
  const floorLayer = document.getElementById("mini-floor");
  const ns = "http://www.w3.org/2000/svg";
  const floors = new Map();
  let current = null;

  function node(tag, attrs = {}) {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }
  const floor = node("g");
  const furniture = node("g", {fill:"#8ca49a", stroke:"#667f73", "stroke-width":.085});
  const thresholds = node("g", {id:"floor-thresholds",fill:"#dbbd83"});
  const walls = node("g", {id:"floor-walls",fill:"none", stroke:"#536d62", "stroke-width":.21});
  floorLayer.replaceChildren(floor, furniture, thresholds, walls);

  // Split each wall at its door openings. Adjacent galleries share the same
  // portal object, so a gap lines up on both sides of the wall.
  function wallPath(room) {
    const b = room.bounds, lines = [];
    for (const edge of ["back", "front", "left", "right"]) {
      const horizontal = edge === "back" || edge === "front";
      const along = horizontal ? "x" : "z", across = horizontal ? "z" : "x";
      const k = b[edge], start = horizontal ? b.left : b.back, end = horizontal ? b.right : b.front;
      const doors = room.doors.filter(door => door.axis === across && Math.abs(door[across] - k) < .05)
        .sort((a, b) => a[along] - b[along]);
      let cursor = start;
      function segment(to) {
        if (to > cursor) lines.push(horizontal ? `M${cursor} ${k}H${to}` : `M${k} ${cursor}V${to}`);
      }
      for (const door of doors) {
        segment(Math.min(end, door[along] - door.width / 2));
        cursor = Math.max(cursor, door[along] + door.width / 2);
      }
      segment(end);
    }
    return lines.join(" ");
  }

  function footprint(x, z, width, depth, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const w = width / 2, d = depth / 2;
    const corners = [[-w,-d], [w,-d], [w,d], [-w,d]].map(([u,v]) =>
      (x + c*u + s*v).toFixed(3) + " " + (z - s*u + c*v).toFixed(3));
    return "M" + corners.join("L") + "Z";
  }
  for (const room of Object.values(world.rooms)) {
    const b = room.bounds;
    const fill = room.wing ? "#eae5d2" : room.show ? "#d7e2d7" : "#ede3c9";
    const slab = node("rect", {x:b.left, y:b.back, width:b.right-b.left, height:b.front-b.back,
      fill, "data-room":room.id});
    floors.set(room.id, {slab, fill});
    floor.append(slab);
    walls.append(node("path", {id:"floor-walls-"+room.id,d:wallPath(room)}));

    const fixtures = [];
    for (const item of room.placements) {
      // The supplementary photographs hang against the perimeter wall.
      if (item.supplemental && !item.scroll) continue;
      const {width, depth} = item.display;
      fixtures.push(footprint(item.x, item.z, width, depth, item.angle));
    }
    // Remaining collision boxes represent the lobby desks and fixed partitions.
    // rooms.js expands each side by 18 cm for walking clearance.
    for (const ob of room.obstacles) {
      const x = (ob.left + ob.right)/2, z = (ob.back + ob.front)/2;
      if (room.placements.some(p => Math.abs(p.x-x) < .001 && Math.abs(p.z-z) < .001)) continue;
      fixtures.push(footprint(x, z, ob.right-ob.left-.36, ob.front-ob.back-.36));
    }
    if (fixtures.length) furniture.append(node("path", {id:"floor-fixtures-"+room.id,d:fixtures.join(" ")}));
  }
  const sills = world.portals.map(({x, z, width, axis}) =>
    footprint(x, z, axis === "x" ? .33 : width, axis === "z" ? .33 : width));
  thresholds.append(node("path", {d:sills.join(" ")}));

  const shortNames = {
    timeline:"年代通史","qin-han":"秦汉","wei-sui":"魏晋至隋",tang:"大唐书脉",song:"两宋笔意",yuan:"元代",ming:"明代",qing:"清代",
    "five-scripts":"五体之间",seal:"篆书",clerical:"隶书",regular:"楷书",running:"行书",cursive:"草书",
    "yan-solo":"颜真卿","zhao-solo":"赵孟頫","huang-solo":"黄庭坚","wang-lineage":"王羲之传承","song-masters":"宋人笔下","ou-yan-liu":"欧颜柳",
    "link-dates-artists":"年代联廊","link-scripts-artists":"书体联廊"
  };
  const shortName = id => shortNames[id] || world.rooms[id].title;
  const textLayer=document.getElementById("mini-labels");
  const labels=Array.from({length:5},()=>{
    const tag=node("g"), mark=node("path", {class:"mini-leader"}), text=node("text", {"text-anchor":"middle"});
    tag.append(mark,text);textLayer.append(tag);
    return {tag,mark,text};
  });
  let points=[], activeWork=null, roomNameRight=-70;
  function setRoom(id) {
    if (current === id) return;
    const previous = floors.get(current), next = floors.get(id);
    if (previous) previous.slab.setAttribute("fill", previous.fill);
    if (next) next.slab.setAttribute("fill", "#faf3de");
    current = id;
    const room=world.rooms[id];
    const name=shortName(id);
    document.getElementById("mini-location").textContent=name;
    roomNameRight=-70+name.length*11;
    points=room.doors.map(d=>{
      const other=d.a===id ? d.b : d.a;
      return {x:d.x,z:d.z,name:shortName(other),door:true};
    });
    for(const p of room.placements) {
      const title=works?.get(p.workId)?.title;
      if(title && !p.supplemental) points.push({x:p.x,z:p.z,name:title.length>7?title.slice(0,6)+"…":title,work:p.workId});
    }
    for(const m of room.landmarks||[]) points.push({x:m.x,z:m.z,name:m.kind==="poster"?"展览海报":m.title});
  }
  function setStation(st) {activeWork=st?.placements[0]?.workId;}
  function positionLabels(pose,scale) {
    const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),ordered=[];
    for(const point of points) {
      const dx=point.x-pose.x,dz=point.z-pose.z,dist=Math.hypot(dx,dz);
      let x=(c*dx-s*dz)*scale, y=(s*dx+c*dz)*scale;
      // Pin a distant corridor doorway to the nearest edge of the square.
      const extent=Math.max(Math.abs(x),Math.abs(y));
      if(extent>76) {
        if(!point.door || (world.rooms[current].show && extent>88)) continue;
        x*=74/extent;y*=74/extent;
      }
      ordered.push({point,x,y,rank:dist+(point.work===activeWork && point.work?-3:0)});
    }
    ordered.sort((a,b)=>a.rank-b.rank);
    // Keep callouts off the player, compass, room name and expand control.
    const occupied=[[-7,-8,7,6],[-77,-77,-48,-58],[-76,59,roomNameRight,77],[62,61,78,78]],names=new Set();
    let used=0;
    for(const {point,x,y} of ordered) {
      if(used===labels.length) break;
      if(names.has(point.name)) continue;
      const half=point.name.length*5.4+1;
      for(const offset of [[0,-6],[0,10],[-half-3,2],[half+3,2],[0,-14],[0,17]]) {
        const yy=Math.max(-70,Math.min(69,y+offset[1])),limit=76-half;
        const xx=Math.max(-limit,Math.min(limit,x+offset[0]));
        const box=[xx-half,yy-5,xx+half,yy+4];
        if(occupied.some(r=>box[0]<r[2]+2 && box[2]>r[0]-2 && box[1]<r[3]+2 && box[3]>r[1]-2)) continue;
        const {tag,mark,text}=labels[used++];
        tag.setAttribute("visibility","visible");tag.dataset.kind=point.door?"door":"work";
        mark.setAttribute("d","M"+x+" "+y+"L"+xx+" "+yy);
        text.setAttribute("x",xx);text.setAttribute("y",yy+3);
        if(text.textContent!==point.name) text.textContent=point.name;
        names.add(point.name);occupied.push(box);break;
      }
    }
    for(;used<labels.length;used++) labels[used].tag.setAttribute("visibility","hidden");
  }
  return {setRoom,setStation,positionLabels,shortName};
};
