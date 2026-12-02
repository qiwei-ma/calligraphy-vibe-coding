"use strict";

window.MuseumAtlas = function createMuseumAtlas(world, works, api) {
  const get=id=>document.getElementById(id);
  const panel=get("museum-map"), board=get("plan-svg"), views=get("map-views"), index=get("map-index");
  const ns="http://www.w3.org/2000/svg", wings=["wing-dates","wing-scripts","wing-artists"];
  let roomId=null, mode="all", chart=null, arrow=null, markerScale=1, lastWidth=0;
  let actions=new Map(), activePoint=null, locationFlag=null;
  function svg(tag,attrs={},label) {
    const el=document.createElementNS(ns,tag);
    for(const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
    if(label!=null) el.textContent=label;
    return el;
  }
  function rect(b,attrs={}) {return svg("rect",{x:b.left,y:b.back,width:b.right-b.left,height:b.front-b.back,...attrs});}
  function buttonGroup(name,run) {
    const group=svg("g",{role:"button",tabindex:"0","aria-label":name});
    group.append(svg("title",{},name));
    group.addEventListener("click",run);
    group.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();run();}});
    return group;
  }
  const center=b=>({x:(b.left+b.right)/2,z:(b.back+b.front)/2});
  function boundsOf(rooms) {
    return {left:Math.min(...rooms.map(r=>r.bounds.left)),right:Math.max(...rooms.map(r=>r.bounds.right)),
      back:Math.min(...rooms.map(r=>r.bounds.back)),front:Math.max(...rooms.map(r=>r.bounds.front))};
  }
  const toScreen=(x,z)=>({x:chart.ox+x*chart.s,y:chart.oy+z*chart.s});
  function wallFloor(parent,id) {
    const use=svg("use",{href:"#floor-walls-"+id,fill:"none",stroke:"#60796d","stroke-width":.19,"pointer-events":"none"});
    parent.append(use);
  }
  function atCamera(pose) {
    if(!arrow || !chart || panel.hidden) return;
    const p=toScreen(pose.x,pose.z);
    const inside=p.x>0 && p.y>0 && p.x<chart.width && p.y<chart.height;
    arrow.setAttribute("visibility",inside?"visible":"hidden");
    arrow.setAttribute("transform",`translate(${p.x} ${p.y}) rotate(${-pose.yaw*180/Math.PI}) scale(${markerScale})`);
  }
  function selection() {
    const entry=actions.get(index.value);
    get("map-go").disabled=!entry;
    if(!activePoint || !locationFlag) return;
    if(!entry?.point) { activePoint.setAttribute("visibility","hidden");locationFlag.setAttribute("visibility","hidden");return; }
    const {x,y}=toScreen(entry.point.x,entry.point.z);
    activePoint.setAttribute("cx",x);activePoint.setAttribute("cy",y);activePoint.setAttribute("visibility","visible");
    const label=entry.name.length>15?entry.name.slice(0,14)+"…":entry.name;
    const half=Math.min(chart.width/2-4,label.length*5.8+6);
    locationFlag.setAttribute("x",Math.max(half,Math.min(chart.width-half,x)));
    locationFlag.setAttribute("y",y>32?y-15:y+23);
    locationFlag.textContent=label;locationFlag.setAttribute("visibility","visible");
  }
  function addIndexGroup(title,entries) {
    const group=document.createElement("optgroup");group.label=title;
    for(const e of entries) {
      const opt=document.createElement("option");opt.value=e.id;opt.textContent=e.name;group.append(opt);actions.set(e.id,e);
    }
    if(entries.length) index.append(group);
  }
  function labelsInRoomList(items,small) {
    for(const r of items) {
      const b=r.bounds, pos=center(b), p=toScreen(pos.x,pos.z);
      const rotated=r.id==="wing-artists",text=small?api.shortName(r.id):r.title;
      const width=(rotated?b.front-b.back:b.right-b.left)*chart.s;
      const height=(rotated?b.right-b.left:b.front-b.back)*chart.s;
      let size=r.wing?Math.max(8.7,Math.min(11.8,height*.82)):small?9.1:Math.min(13.3,Math.max(10.6,chart.s*2));
      const count=Math.max(2,Math.floor((width-3)/size)),str=text.replace(/[：、]/g,"");
      const pattern=new RegExp(".{1,"+count+"}","gu");
      const lines=(str.length<=count?[str]:text.split("：")).flatMap(part=>part.replace(/、/g,"").match(pattern)||[part]);
      const lineH=size*1.14;
      if(!r.wing && lines.length*lineH>height+3) {
        size=Math.max(8.3,Math.min(size,height/(lines.length*1.13)));
      }
      const label=svg("text",{class:"atlas-room-name"+(r.wing?" atlas-corridor-name":""),"font-size":size,
        transform:`translate(${p.x} ${p.y})`+(rotated?" rotate(-90)":""),"text-anchor":"middle","pointer-events":"none"});
      lines.forEach((v,i)=>label.append(svg("tspan",{x:0,y:(i-(lines.length-1)/2)*size*1.12+size*.32},v)));
      board.append(label);
    }
  }
  function corridorLandmarks(rooms) {
    const entries=[],named=new Set();
    for(const r of rooms) for(const [i,m] of (r.landmarks||[]).entries()) {
      const [nx,nz]=m.normal;
      const approach=[1.28,1,.72].map(d=>({x:m.x+nx*d,z:m.z+nz*d,lookAt:[m.x,1.45,m.z]}))
        .find(p=>world.roomAt(p.x,p.z)===r.id && world.walkable(p.x,p.z));
      if(!approach) continue;
      const run=()=>api.approach(approach,m.title), name=r.title+" / "+m.title;
      entries.push({id:"landmark-"+r.id+"-"+i,name,point:m,run});
      if(mode==="all") continue;
      const p=toScreen(m.x,m.z), tag=buttonGroup(name,run);tag.setAttribute("class","atlas-landmark");
      tag.append(svg("circle",{cx:p.x,cy:p.y,r:m.kind==="poster"?2:3.6,class:"atlas-feature-dot"}));
      if(m.kind!=="poster"&&!named.has(m.title)) {
        // Scene windows look out onto unbuilt space. Labels sit on that side of the wall.
        const x=Math.max(20,Math.min(chart.width-20,p.x-nx*17)),y=Math.max(8,Math.min(chart.height-8,p.y-nz*14));
        tag.append(svg("text",{x,y:y+3.1,"text-anchor":"middle"},m.title));named.add(m.title);
      }
      board.append(tag);
    }
    addIndexGroup("廊中地标与海报",entries);
  }
  function overview(rooms,g) {
    for(const r of rooms) {
      const group=buttonGroup(r.title,()=>api.visit(r.id));
      group.dataset.room=r.id;group.setAttribute("class","atlas-region");
      const wing=r.wingId || r.id;
      const color=r.id==="hall"?"#ecd6a4":r.wing?"#ede4ca":wing==="wing-dates"?"#d9e5d4":wing==="wing-scripts"?"#d8e4e5":"#eadac8";
      group.append(rect(r.bounds,{class:"atlas-slab",style:"fill:"+color}));g.append(group);
    }
    for(const r of rooms) wallFloor(g,r.id);
    g.append(svg("use",{href:"#floor-thresholds","pointer-events":"none"}));
    labelsInRoomList(rooms,chart.width<485 && mode==="all");
    for(const wing of wings) addIndexGroup(world.rooms[wing].title,rooms.filter(r=>r.wingId===wing).map(r=>({
      id:r.id,name:r.title,point:center(r.bounds),run:()=>api.visit(r.id)})));
    addIndexGroup("大厅与回廊",rooms.filter(r=>!r.show).map(r=>({id:r.id,name:r.title,point:center(r.bounds),run:()=>api.visit(r.id)})));
    corridorLandmarks(rooms);
  }
  function detail(room,g) {
    const stops=world.stations[room.id],main=stops.filter(s=>!s.optional),occupied=[],labels=[],markers=[];
    const placements=room.placements, roomDoors=new Map();
    const border=rect(room.bounds,{style:"fill:#f8f2df;stroke:none"});g.append(border);
    wallFloor(g,room.id);
    g.append(svg("use",{href:"#floor-fixtures-"+room.id,fill:"#b6c6b4",stroke:"#6e8274","stroke-width":.08}));
    g.append(svg("polyline",{points:api.route(room.id),fill:"none",stroke:"#a98158","stroke-width":.10,"stroke-dasharray":".30 .20"}));
    for(const d of room.doors) {
      const other=d.a===room.id?d.b:d.a,dx=d.axis==="z"?d.width/2:0,dz=d.axis==="x"?d.width/2:0;
      g.append(svg("line",{x1:d.x-dx,y1:d.z-dz,x2:d.x+dx,y2:d.z+dz,stroke:"#d4aa65","stroke-width":.3}));
      if(!roomDoors.has(other)) roomDoors.set(other,{x:d.x,z:d.z,id:"door-"+other,name:"通往"+world.rooms[other].title,run:()=>api.visit(other)});
    }
    function occupy(x,y,w,h) { occupied.push([x-w/2,y-h/2,x+w/2,y+h/2]); }
    for(const st of stops) {
      const p=toScreen(st.x,st.z),group=buttonGroup(st.title,()=>api.station(room.id,st.index));
      group.setAttribute("class","atlas-station"+(st.optional?" branch":"")+(api.active()===st.index?" current":""));
      group.dataset.station=st.index;group.dataset.seen=String(api.seen(room.id,st.index));
      const number=st.optional?"支":String(main.indexOf(st)+1);
      const rad=chart.width<450?7.5:9;
      group.append(svg("circle",{cx:p.x,cy:p.y,r:rad}),svg("text",{x:p.x,y:p.y+3.5,"text-anchor":"middle"},number));
      markers.push(group);occupy(p.x,p.y,rad*2+2,rad*2+2);
    }
    for(const d of roomDoors.values()) labels.push({...d,text:"至"+api.shortName(d.id.slice(5)),type:"exit"});
    const mainPieces=new Set(stops.map(st=>st.placements[0]?.id));
    const ordered=[...placements].sort((a,b)=>Number(mainPieces.has(b.id))-Number(mainPieces.has(a.id))||Number(a.supplemental||false)-Number(b.supplemental||false));
    for(const pl of ordered) {
      const name=works.get(pl.workId).title,p=toScreen(pl.x,pl.z),run=()=>api.place(pl);
      const group=buttonGroup(name,run);group.dataset.placement=pl.id;
      group.append(svg("circle",{class:"atlas-poi",cx:p.x,cy:p.y,r:3.1}));g.after(group);
      labels.push({x:pl.x,z:pl.z,name,text:name.replace(/（[^（）]+）$/u,""),type:"work",run});
    }
    const placedNames=new Set();
    for(const pin of labels) {
      if(placedNames.has(pin.name)) continue;
      const pos=toScreen(pin.x,pin.z), available=chart.width<450?6:10;
      const text=pin.text.length>available?pin.text.slice(0,available-1)+"…":pin.text;
      const font=chart.width<450?10:11.3, half=text.length*font/2+2;
      let slot=null;
      for(const [dx,dy] of [[0,-11],[0,14],[half+7,0],[-half-7,0],[0,-24],[0,27],[half+5,-12],[-half-5,12]]) {
        const x=Math.max(half+3,Math.min(chart.width-half-3,pos.x+dx)),y=pos.y+dy;
        if(y<9||y>chart.height-8) continue;
        if(!occupied.some(r=>x-half<r[2]+2&&x+half>r[0]-2&&y-6<r[3]+2&&y+6>r[1]-2)){slot={x,y};break;}
      }
      if(!slot) continue;
      const tag=buttonGroup(pin.name,pin.run);tag.setAttribute("class","atlas-callout "+pin.type);
      tag.append(svg("line",{x1:pos.x,y1:pos.y,x2:slot.x,y2:slot.y,stroke:"#889585","stroke-width":.75}),
        svg("text",{x:slot.x,y:slot.y+font*.34,"text-anchor":"middle","font-size":font},text));
      board.append(tag);occupy(slot.x,slot.y,half*2,13);placedNames.add(pin.name);
    }
    board.append(...markers);
    addIndexGroup("导览站",stops.map(st=>({id:"stop-"+st.index,name:(st.optional?"支线":"第 "+(main.indexOf(st)+1)+" 站")+" · "+st.title,point:st,run:()=>api.station(room.id,st.index)})));
    addIndexGroup("展品位置",placements.map(pl=>({id:pl.id,name:works.get(pl.workId).title+(pl.supplemental?" · 对读":"")+(pl.studyIndex?" "+(pl.studyIndex+1):""),point:pl,run:()=>api.place(pl)})));
    addIndexGroup("展厅出口",[...roomDoors.values()].map(d=>({...d,point:d})));
  }

  function draw() {
    if(panel.hidden || !roomId) return;
    const room=world.rooms[roomId],width=Math.max(235,Math.floor(board.clientWidth));
    lastWidth=width;
    const all=Object.values(world.rooms),local=mode==="room",rooms=local?[room]:mode==="all"?all:all.filter(r=>r.id===mode||r.wingId===mode);
    const b=boundsOf(rooms),w=b.right-b.left,h=b.front-b.back;
    const compactLandscape=innerHeight<520 && innerWidth>innerHeight;
    const height=compactLandscape?Math.max(155,Math.min(280,innerHeight-104)):Math.round(Math.min(450,Math.max(local?245:195, Math.min(width*(local?.70:.61),width*h/w+39))));
    board.style.height=height+"px";board.setAttribute("viewBox","0 0 "+width+" "+height);
    const pad=local?(width<470?27:39):10,scale=Math.min((width-pad*2)/w,(height-pad*2)/h);
    chart={width,height,s:scale,ox:(width-scale*w)/2-b.left*scale,oy:(height-scale*h)/2-b.back*scale};
    const label=local?room.title:mode==="all"?"全馆导览图":world.rooms[mode].title+"导览图";
    get("map-title").textContent=label;
    get("map-here").textContent="你在这里　"+(room.wingId?world.rooms[room.wingId].title+" / ":"")+room.title;
    const scaleM=scale>13?2:scale>6?5:10, bar=get("map-scale");
    bar.textContent=scaleM+" 米";bar.style.setProperty("--scale-length",(scaleM*scale)+"px");
    const options=[["all","全馆"],...wings.map(w=>[w,world.rooms[w].title])];
    if(room.show) options.unshift(["room","本厅"]);
    if(views.dataset.room!==roomId) {
      views.replaceChildren();views.dataset.room=roomId;
      for(const [id,title] of options) {const btn=document.createElement("button");btn.type="button";btn.textContent=title;btn.dataset.map=id;
        btn.onclick=()=>{mode=id;draw();};views.append(btn);}
    }
    for(const btn of views.children) btn.setAttribute("aria-pressed",String(btn.dataset.map===mode));
    board.replaceChildren();
    const g=svg("g",{transform:`translate(${chart.ox} ${chart.oy}) scale(${scale})`});board.append(g);
    const previous=index.value;actions.clear();index.replaceChildren(new Option(local?"定位展品、站点或出口":"定位展览或展廊",""));
    if(local) detail(room,g);else overview(rooms,g);
    const key=get("map-key");key.replaceChildren();
    for(const [symbol,word] of (local?[["station","观看站"],["piece","展品"],["route","主线"],["door","门洞"]]:[["gallery","展厅"],["corridor","回廊"],["door","门洞"]])) {
      const swatch=document.createElement("span");swatch.dataset.symbol=symbol;swatch.textContent=word;key.append(swatch);
    }
    key.append(document.createTextNode(local?"点作品名到展位":"点展名入馆"));
    get("map-index-label").textContent=local?"本厅索引":mode==="all"?"全馆索引":"展廊索引";
    markerScale=width<450?.84:1;
    arrow=svg("path",{class:"atlas-player",d:"M0 -8 L5.5 6 L0 4 L-5.5 6 Z","pointer-events":"none"});
    activePoint=svg("circle",{class:"atlas-selected",r:6.8,"pointer-events":"none"});
    locationFlag=svg("text",{class:"atlas-flag","text-anchor":"middle","pointer-events":"none"});
    board.append(arrow,activePoint,locationFlag);
    if(actions.has(previous)) index.value=previous;
    selection();atCamera(api.pose());
  }
  function update(id,opening=false) {
    if(panel.hidden) return;
    if(roomId!==id || opening) {roomId=id;mode=world.rooms[id].show?"room":"all";}
    draw();
  }
  index.onchange=selection;
  get("map-go").onclick=()=>actions.get(index.value)?.run();
  new ResizeObserver(()=>{
    if(!panel.hidden && Math.floor(board.clientWidth)!==lastWidth) draw();
  }).observe(board);
  return {update,atCamera};
};
