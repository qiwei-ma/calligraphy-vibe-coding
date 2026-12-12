"use strict";

window.MuseumVisit = function createMuseumVisit(world, catalog, originals) {
  const get = id => document.getElementById(id);
  const shows = new Map(catalog.shows.map(show => [show.id,show]));
  const works = new Map(originals.map(work => [work.id,work]));
  const records = MuseumCollection(originals,catalog.notes);
  const places = new Map(), byWork = new Map(), scrolls = new Map();
  const miniFloor = MuseumMinimap(world,works);
  const miniWorld=get("mini-world"), miniCompass=get("mini-compass");
  const miniRoute=get("mini-route"), miniTrail=get("mini-trail"), miniStop=get("mini-stop");
  const miniScale=5.4; // SVG units per metre, kept constant across thresholds.
  let mapX, mapZ, mapYaw;
  const storageKey = "walk-to-the-stele.museum.v1";
  const visited = {}, cursors = {};
  let restored, retainedSelection, retainedScroll, roomId="", group="年代", journey=null, paused=false, ready=false;
  let routeLevel="show";
  let activeStops=[], pins=[], focusTargets=[], saveTimer=0, lastSavedPosition="";
  const roomTitle = id => shows.get(id)?.title || world.rooms[id]?.title || "公共回廊";
  const itemsFor = id => world.stations[id] || [];
  const visitedAt = id => visited[id] ||= new Set();
  const seen = (id,index) => visitedAt(id).has(index);
  const currentIndex = () => cursors[roomId] ?? 0;
  const mainStops = id => itemsFor(id).filter(s => !s.optional);
  const positionOf = p => p.stand;
  function element(tag,text,cls) {
    const el=document.createElement(tag);
    if(text!=null) el.textContent=text;
    if(cls) el.className=cls;
    return el;
  }
  function button(text,fn,cls) {
    const el=element("button",text,cls);
    el.type="button"; el.addEventListener("click",fn);
    return el;
  }
  const validPlacement = (room,work,id) => room?.placements.find(p=>p.id===id && (!work || p.workId===work));
  function snapshot() {
    const pose=inspection ? (groundAnchor || inspection.stand) : camera;
    const pl=validPlacement(world.rooms[roomId],selected?.id,selected?.placementId);
    return {pose:pose && {x:pose.x,z:pose.z,yaw:pose.yaw,pitch:pose.pitch},
      selection:{room:roomId,level:inspection?"place":routeLevel,work:pl?.workId,placement:pl?.id,stop:itemsFor(roomId)[currentIndex()]?.id},paused,
      scroll:inspection?.phase==="viewing" ? {work:inspection.exhibit.id,placement:inspection.exhibit.placementId,
        unroll:handscrollOpen,length:handscrollLength,zoom:inspection.zoom,
        offsetX:camera.x-inspection.exhibit.scroll.x,offsetZ:camera.z-inspection.exhibit.scroll.z} : null,
      reading:MuseumReader.state()};
  }
  function capture() {
    if(!ready || journey) return;
    const state=snapshot();
    if(!state.pose || !atFloor(state.pose.x,state.pose.z)) return;
    const savedCursors={},savedVisits={};
    for(const [room,index] of Object.entries(cursors)) savedCursors[room]=itemsFor(room)[index]?.id;
    for(const [room,indices] of Object.entries(visited)) savedVisits[room]=[...indices].map(i=>itemsFor(room)[i]?.id).filter(Boolean);
    try {
      localStorage.setItem(storageKey,JSON.stringify({v:2,layout:MuseumNavigation.layout,...state,cursors:savedCursors,visited:savedVisits}));
    } catch { /* Local-file storage can be disabled. */ }
    window.museumNavigation?.remember();
  }
  function save() {clearTimeout(saveTimer);saveTimer=setTimeout(capture,420);}
  function validGround(pose,room) {
    return pose && [pose.x,pose.z,pose.yaw,pose.pitch].every(Number.isFinite) &&
      atFloor(pose.x,pose.z) && world.roomAt(pose.x,pose.z)===room?.id;
  }
  try {
    const value=JSON.parse(localStorage.getItem(storageKey));
    if(value?.v===1 || value?.v===2) {
      const indexFor=(room,key)=>itemsFor(room).findIndex(s=>s.id===MuseumNavigation.stopFromSave(value.v,room,key));
      for(const [room,keys] of Object.entries(value.visited || {})) {
        if(shows.has(room) && Array.isArray(keys)) visited[room]=new Set(keys.map(k=>indexFor(room,k)).filter(i=>i>=0));
      }
      for(const [room,key] of Object.entries(value.cursors || {})) {
        const index=indexFor(room,key);if(index>=0)cursors[room]=index;
      }
      const room=world.rooms[value.selection?.room],pose=value.pose;
      if(room) {
        const old=value.selection;
        const id=MuseumNavigation.placementFromSave(value.v,room.id,old.placement);
        const placement=validPlacement(room,old.work,id) || room.placements.find(p=>p.workId===old.work);
        const sameLayout=value.layout===MuseumNavigation.layout;
        const guided=itemsFor(room.id)[cursors[room.id]];
        const sharedStop=!value.paused && guided && (!placement || guided.placements.includes(placement));
        if(sameLayout && validGround(pose,room)) restored={...pose,y:eyeHeight};
        else if(shows.has(room.id)) restored=stopPose((sharedStop ? guided : placement?.stand) || guided || room.entry);
        retainedSelection=placement ? {...old,placement:placement.id,level:old.level || (sharedStop?"stop":"place")} : old;
        retainedScroll=sameLayout ? value.scroll : null;
        paused=Boolean(value.paused);
      }
    }
  } catch { /* Invalid saves open at the entrance. */ }
  window.addEventListener("pagehide",capture);
  function caption(item) {
    return item.studyLabel || records.get(item.id)?.text || item.caption;
  }
  function rollScaleLabel(item) {
    return item.scroll.rolls.map((roll,i)=>{
      const scale=roll.scale;
      return (item.scroll.rolls.length>1?"卷"+(i+1)+" · ":"")+(scale?.label || ("展长 "+Number(roll.length.toFixed(2))+" 米"));
    }).join(" ／ ");
  }
  function metadata(item) {
    const r=records.get(item.id);
    return [r.period,r.script,r.version || r.maker,item.scroll?.fixed?rollScaleLabel(item):item.studyScreen?"数字对读屏":r.sizeLabel].filter(Boolean).join(" · ");
  }
  function shortMetadata(item) {
    const r=records.get(item.id);
    return [r.period,r.script,r.maker===r.period?"":r.maker,r.coverage.label,item.scroll?.fixed?rollScaleLabel(item):r.rollScales?.length?r.sizeLabel:r.displayMedium==="screen"?"数字阅览":r.scaleStatus==="estimated"?"岩面估算":"原寸"].filter(Boolean).join(" · ");
  }
  function record(item) {
    const r=records.get(item.id);
    const scope=r.coverage;
    const lines=[item.studyLabel,"主展位所见 · "+scope.scene,scope.reading];
    if(item.scroll?.fixed) {
      lines.splice(1,2,rollScaleLabel(item),...item.scroll.rolls.map(roll=>roll.scale?.basis),...window.MuseumScrollEditions[item.id].rolls.map(roll=>roll.scope),r.version);
    } else if(item.studyScreen) {
      const {width,height}=item.studyScreen;
      lines.push("此处屏面 "+Math.round(width*100)+" × "+Math.round(height*100)+" 厘米",
        "馆藏记录 · "+r.text,r.version,r.scaleStatus==="unknown"?"实物尺幅待核":"作品尺幅 · "+r.sizeLabel);
    } else lines.push(r.text,r.version,r.sizeLabel);
    if(r.scope && r.scope!==r.sizeLabel && r.scope!==r.text) lines.push("馆藏影像范围 · "+r.scope);
    if(r.events.length) lines.push(r.events.map(([k,v])=>k+" "+v).join("　/　"));
    if(Object.keys(r.roles).length) lines.push(r.maker);
    for(const m of r.measurements) lines.push(m.part+"　宽 "+Number((m.width*100).toFixed(2))+" × 高 "+Number((m.height*100).toFixed(2))+" 厘米");
    const nodes=[...new Set(lines.filter(Boolean))].map(t=>element("p",t));
    const detail=catalog.notes[item.id] || {};
    const links=[["馆藏记录",r.source],["拓本释文",detail.rubbingReference],["角色考证",detail.roleReference],["本幅尺幅",detail.measurementReference],...item.credits];
    const urls=new Set();
    if(item.scroll?.fixed)for(const roll of item.scroll.rolls)links.unshift(["展卷尺幅出处",roll.scale?.source]);
    for(const [label,url] of links) {
      if(!url || urls.has(url))continue;
      const a=element("a",label);a.href=url;a.target="_blank";a.rel="noopener";
      nodes.push(a,element("br"));urls.add(url);
    }
    dialog("《"+item.title+"》展件记录",nodes);
  }
  function slideCaption(item,i) {
    const r=records.get(item.id);
    if(!r)return "";
    return i===0 ? [...new Set([r.text,r.scope].filter(Boolean))].join("　") : r.version;
  }
  function prefetch(st) {
    const keys=(st?.placements || []).flatMap(p=>p.display?.panels?.map(panel=>panel.image) || [p.display?.image]);
    window.MuseumAssets?.prefetch(keys.filter(Boolean));
  }
  for(const p of world.placements) {
    const base=works.get(p.workId), anchor=positionOf(p);
    if(!base || !anchor) continue;
    const from={x:anchor.x,z:anchor.z,lookAt:anchor.lookAt || p.lookAt};
    const stops=[{...from,label:"走到展位前"}];
    if(p.scroll?.fixed) {
      const mount=p.scroll,z=mount.z+mount.caseDepth/2+.65;
      const endX=mount.x-mount.length/2+Math.min(.15,mount.length/3);
      stops[0].label="走到卷首";
      stops.push({...from,label:"探身俯看",overhead:true});
      if(mount.length>.85 && world.walkable(endX,z))stops.push({label:"走到卷尾",x:endX,z,lookAt:[endX,mount.y,mount.z]});
    } else if(p.scroll) {
      const front={x:p.scroll.x,z:p.scroll.z+1.04,lookAt:[p.scroll.x,p.scroll.y,p.scroll.z]};
      stops.push({...front,label:"展卷阅读",overhead:true,unroll:true},{...front,label:"正上方俯看",overhead:true});
    } else {
      const point=from.lookAt, dx=anchor.x-point[0], dz=anchor.z-point[2], d=Math.hypot(dx,dz);
      if(d>1.05) {
        const near={lookAt:point,x:point[0]+dx/d*.85,z:point[2]+dz/d*.85};
        if(world.walkable(near.x,near.z)) stops.push({...near,label:"靠近看细节"});
      }
    }
    const item={...base,placementId:p.id,scroll:p.scroll || null,stops,studyLabel:p.studyLabel,studyIndex:p.studyIndex,
      studyScreen:p.supplemental && p.display?.kind==="screen" ? p.display : null,
      stoneView:p.stoneView,rubbingView:p.rubbingView,stonePoint:p.stonePoint};
    places.set(p.id,item);
    if(!byWork.has(p.workId)) byWork.set(p.workId,[]);
    byWork.get(p.workId).push(p);
    if(item.scroll) {
      if(!scrolls.has(p.roomId)) scrolls.set(p.roomId,[]);
      scrolls.get(p.roomId).push({item,...scrollCaseBounds(item.scroll)});
    }
  }
  function dialog(title,nodes) {
    window.museumLook?.exit();
    const dlg=get("museum-dialog");
    get("museum-dialog-title").textContent=title;
    get("museum-dialog-body").replaceChildren(...nodes);
    if(!dlg.open) {
      if(!inspection && (journey || walkPlan)) interrupt();
      held.clear();dlg.showModal();
    }
  }
  get("controls-help").onclick=()=>{
    MuseumHUD.close(false);
    dialog("操作说明",[
      element("p","电脑 · 方向键或 WASD 行走，两键可斜走。点击画面后移动鼠标转头，Esc 退出环视。"),
      element("p","键盘 · Tab 到展厅画面后，用 Q / E 左右转身，R / F 抬头或低头。用 Tab 选择目录、地图和展件按钮，Enter 打开。"),
      element("p","触屏 · 一只手按住方向箭头走路，另一只手在画面上拖动转头。靠近长案后可以俯身沿卷读。"),
      element("p","头显 · 长按扳机或握把打开选展。菜单中短握切换选项，短扣扳机确认；仅有扳机时长按切换选项。")
    ]);
  };
  function closeDialog(){get("museum-dialog").close();}
  get("museum-dialog-close").onclick=closeDialog;
  get("museum-dialog").addEventListener("click",e=>{if(e.target===get("museum-dialog")) closeDialog();});
  function destination(label,subtext,fn) {
    const b=button("",()=>{closeDialog();fn();},"destination");
    b.append(element("strong",label),element("small",subtext));
    return b;
  }
  function go(anchor,label,onArrival) {
    window.museumLook?.exit();
    if(get("catalogue-drawer").open) get("catalogue-drawer").close();
    MuseumHUD.close(false);
    if(!get("museum-map").hidden) mapVisible(false);
    closeRubbingGuide();
    const pose=anchor.lookAt ? stopPose(anchor) : {...anchor,y:eyeHeight};
    if(!pose || !Number.isFinite(pose.x)) return;
    window.museumNavigation?.remember();
    journey={label};
    paused=false;
    get("travel-status").textContent="前往"+label;
    repaintActions();
    const arrived=()=>{
      journey=null;
      get("travel-status").textContent="";
      syncRoom();
      onArrival?.();
      window.museumNavigation?.sceneChanged();
      repaintPanel();
      save();
    };
    if(xrFloor && xrSession) {relocateXR(pose);arrived();}
    else travel(pose,arrived);
    viewCanvas.focus({preventScroll:true});
  }
  function visit(id) {
    if(id==="hall") {
      go(world.start,"总大厅",()=>{});
    } else if(shows.has(id)) {
      const list=itemsFor(id);
      const index=cursors[id] ?? 0;
      const st=list[index] || list[0];
      prefetch(st);
      const onEntry=()=>{
        if(!st) return;
        // An exhibition starts at its own entrance, leaving the visitor in control.
        selectStation(id,st.index,false);
      };
      go(world.rooms[id].entry,roomTitle(id),onEntry);
    } else if(world.rooms[id]) {
      go(world.rooms[id].entry,roomTitle(id),()=>{});
    }
  }
  function selectStation(id,index,walk=true) {
    const st=itemsFor(id)[index];
    if(!st) return;
    prefetch(st);
    const item=places.get(st.placements[0]?.id);
    function activate() {
      cursors[id]=index;routeLevel=walk?"stop":"show";
      if(item) choose(item);
      paused=false;
      if(Math.hypot(camera.x-st.x,camera.z-st.z)<1.15) visitedAt(id).add(index);
      prefetch(itemsFor(id).find(s=>s.index>index && !s.optional));
      repaintPanel();save();
    }
    if(walk) go(st,st.title,activate);
    else {if(roomId===id) activate();else save();}
  }
  function toPlace(p,walk=true) {
    const item=places.get(p.id);
    if(!item) return;
    const arrive=()=>{
      routeLevel="place";
      const stops=itemsFor(p.roomId), current=stops[cursors[p.roomId]];
      const st=current?.placements.includes(p) ? current : stops.find(s=>s.placements.includes(p));
      if(st) cursors[p.roomId]=st.index;
      choose(item);repaintPanel();save();
    };
    if(walk) go(p.stand,item.title,arrive); else arrive();
  }
  function locate(item) {
    const all=byWork.get(item.id) || [];
    const sorted=[...all].sort((a,b)=>Number(b.roomId===roomId)-Number(a.roomId===roomId));
    const dests=sorted.map(p=>destination(roomTitle(p.roomId),p.studyLabel || itemsFor(p.roomId).find(s=>s.placements.some(q=>q.id===p.id))?.title || "邻展 · "+item.title,()=>toPlace(p)));
    dialog("《"+item.title+"》的展位",dests);
  }
  function deskFor(workId) {
    const desks=(byWork.get(workId) || []).filter(p=>p.scroll?.fixed);
    return desks.find(p=>p.roomId===roomId && p.id===selected?.placementId) ||
      desks.find(p=>p.roomId===roomId) || desks.find(p=>shows.get(p.roomId)?.group==="书家") || desks[0];
  }
  function passageStop(p,focus) {
    const anchor=MuseumNavigation.passageAnchor(p?.scroll,focus);
    if(!anchor) return null;
    return atFloor(anchor.x,anchor.z) ? anchor : {...p.stand,lookAt:anchor.lookAt};
  }
  function goToPassage(workId,focus) {
    const p=deskFor(workId), stop=passageStop(p,focus);
    if(!stop) return;
    go(stop,works.get(workId).title,()=>toPlace(p,false));
  }
  function showTab(showsVisible) {
    get("show-index").hidden=!showsVisible;get("art-index").hidden=showsVisible;
    get("browse-art").setAttribute("aria-pressed",String(!showsVisible));
    get("browse-shows").setAttribute("aria-pressed",String(showsVisible));
  }
  function openCatalogue(category,search=false) {
    window.museumLook?.exit();
    MuseumHUD.close(false);
    if(!get("museum-map").hidden) mapVisible(false);
    const drawer=get("catalogue-drawer");
    if(!inspection && (journey || walkPlan)) interrupt();
    held.clear();
    if(category) {group=category;renderIndex();}
    showTab(!search);
    if(!drawer.open) drawer.showModal();
    get("catalogue-toggle").setAttribute("aria-expanded","true");
    if(search) workSearch.focus({preventScroll:true});
  }
  function renderIndex() {
    const buttons=["年代","书体","书家"].map(g=>{
      const b=button(g,()=>{group=g;renderIndex();get("index-groups").querySelector("[aria-pressed=true]").focus({preventScroll:true});});
      b.setAttribute("aria-pressed",String(group===g));return b;
    });
    get("index-groups").replaceChildren(...buttons);
    const cards=catalog.shows.filter(show=>show.group===group).map(show=>{
      const b=button("",()=>visit(show.id),"show-card");
      b.dataset.show=show.id;
      const first=itemsFor(show.id)[0]?.placements?.[0];
      const anchor=works.get(first?.workId)?.title;
      const s=element("span");
      s.append(element("strong",show.title),element("span",show.theme,"show-theme"));
      const details=[anchor?"首件《"+anchor+"》":"",mainStops(show.id).length+" 站","约 "+show.minutes+" 分钟"];
      s.append(element("small",details.filter(Boolean).join(" · ")));
      b.append(s);b.setAttribute("aria-current",String(roomId===show.id));return b;
    });
    get("show-list").replaceChildren(...cards);
  }
  function blocked() {
    journey=null;paused=true;
    get("travel-status").textContent="当前位置到目标的步行路线未连通";
    repaintActions();
  }
  function interrupt() {
    if(inspection) return;
    if(journey || walkPlan || (shows.has(roomId) && !paused)) {
      journey=null;walkPlan=null;paused=true;get("travel-status").textContent="自由步行";repaintActions();
    }
  }
  function nearest() {
    const origin=currentGround();
    const candidates=activeStops.map(st=>({st,d:Math.hypot(origin.x-st.x,origin.z-st.z)})).sort((a,b)=>a.d-b.d);
    let nearestStop=null,best=Infinity;
    for(const {st,d} of candidates) {
      if(d>best) break;
      const path=museumPath.route(origin,st);
      if(!path.length) continue;
      let cost=0,p=origin;
      for(const q of path){cost+=Math.hypot(q.x-p.x,q.z-p.z);p=q;}
      if(cost<best){nearestStop=st;best=cost;}
    }
    if(nearestStop) selectStation(roomId,nearestStop.index);
  }
  function nextStation() {
    const main=mainStops(roomId);
    const current=currentIndex();
    const currentStop=activeStops[current];
    const owner=currentStop?.optional ? Math.max(0,activeStops.findIndex(s=>s.id===currentStop.after)) : current;
    const chosen=!seen(roomId,owner) ? activeStops[owner] : main.find(s=>s.index>owner && !seen(roomId,s.index)) || main.find(s=>!seen(roomId,s.index));
    if(chosen) selectStation(roomId,chosen.index);else visit("hall");
  }
  function repaintActions() {
    if(!ready) return;
    const nodes=[], quick=get("quick-next");
    let primaryLabel, primaryAction;
    if(journey) {
      primaryLabel="停止前往";primaryAction=()=>{interrupt();render();};
    }
    else if(shows.has(roomId)) {
      const main=mainStops(roomId), done=main.every(st=>seen(roomId,st.index));
      const first=!seen(roomId,currentIndex());
      primaryLabel=done?"回大厅":paused?"接回最近站":first?"走到本站":"下一站";
      primaryAction=done?()=>visit("hall"):paused?nearest:nextStation;
      if(!done && !paused) nodes.push(button("自由走",()=>{paused=true;MuseumHUD.close(false);viewCanvas.focus({preventScroll:true});repaintPanel();}));
      if(done) for(const id of (shows.get(roomId).next||[]).slice(0,2)) if(shows.has(id)) nodes.push(button("去"+roomTitle(id),()=>visit(id)));
    } else if(roomId==="hall") {
      const routeImages={"年代":"《散氏盘铭文》拓影局部","书体":"徐三庚《七言联》篆书局部","书家":"苏轼《寒食帖》局部"};
      for(const category of ["年代","书体","书家"]) {
        const count=catalog.shows.filter(s=>s.group===category).length;
        const b=button("",()=>openCatalogue(category),"route-entry");
        b.dataset.category=category;b.title="按"+category+"选展 · 配图"+routeImages[category];
        b.append(element("strong","按"+category),element("small",count+" 场展览"));
        nodes.push(b);
      }
    } else {
      nodes.push(button("选展览",()=>openCatalogue(group),"primary"),button("返回总大厅",()=>visit("hall")));
    }
    if(primaryAction) {
      nodes.unshift(button(primaryLabel,primaryAction,"primary"));
      quick.querySelector(".dock-title").textContent=primaryLabel;
    }
    quick.hidden=!primaryAction;
    quick.onclick=primaryAction || null;
    get("tour-actions").replaceChildren(...nodes);
  }
  function repaintPanel() {
    if(!ready) return;
    const show=shows.get(roomId);
    const st=activeStops[currentIndex()];
    const line=get("station-line"),chips=get("station-works");
    get("location-name").textContent=roomTitle(roomId);
    get("location-kind").textContent=show ? show.group+"展" : "";
    get("tour-title").textContent=show && st ? st.title : roomId==="hall"?"参观路线":"相邻展厅";
    const main=mainStops(roomId), count=main.filter(s=>seen(roomId,s.index)).length;
    get("tour-toggle").querySelector(".dock-title").textContent=show?"导览":"参观路线";
    get("tour-toggle").querySelector(".dock-meta").textContent=show?count+" / "+main.length:"";
    get("tour-toggle").setAttribute("aria-label",show?"参观导览，已看 "+count+" 站，共 "+main.length+" 站":"参观路线");
    get("work-toggle").hidden=!show;
    const branches=activeStops.filter(s=>s.optional);
    get("tour-kicker").textContent=show ? "主线 "+count+"/"+main.length+(branches.length?"　支线 "+branches.filter(s=>seen(roomId,s.index)).length+"/"+branches.length:"") : "";
    get("tour-note").textContent=st ? [st.note,st.action].filter(Boolean).join(" ") :
      roomId==="hall"?"":
      "沿门楣选择展览，门内的作品与观看站点依序展开。";
    line.replaceChildren();chips.replaceChildren();
    if(show) {
      for(const stop of activeStops) {
        const b=button(stop.optional?"支 · "+stop.title:String(main.indexOf(stop)+1),()=>selectStation(roomId,stop.index));
        const current=stop.index===currentIndex(), visited=seen(roomId,stop.index);
        b.title=stop.title;b.setAttribute("aria-label",stop.title+(visited?"，已参观":""));b.dataset.station=stop.index;
        if(current) b.setAttribute("aria-current","step");
        b.dataset.active=String(current);b.dataset.seen=String(visited);line.append(b);
      }
      const related=shows.get(roomId)?.stops[currentIndex()]?.related;
      if(related) chips.append(button("从本站去《"+roomTitle(related)+"》 ↗",()=>visit(related),"related-tour"));
      else if(main.at(-1)?.index===currentIndex()) {
        for(const id of show.next.slice(0,2)) if(shows.has(id)) chips.append(button("连展 · "+roomTitle(id)+" ↗",()=>visit(id),"related-tour"));
      }
      for(const p of st?.placements || []) {
        const item=places.get(p.id);if(item) chips.append(button("《"+item.title+"》",()=>toPlace(p)));
      }
    }
    repaintActions();updateMiniRoute(st);drawMap();
  }
  function mapVisible(yes) {
    const panel=get("museum-map"), restoreFocus=!yes && panel.contains(document.activeElement);
    if(yes) {
      window.museumLook?.exit();
      MuseumHUD.close(false);
      closeRubbingGuide();
      if(!inspection && (journey || walkPlan)) interrupt();
    }
    panel.hidden=!yes;
    get("plan-toggle").setAttribute("aria-expanded",String(yes));
    if(yes) {drawMap(true);panel.scrollTop=0;get("map-close").focus({preventScroll:true});}
    else if(restoreFocus) get("plan-toggle").focus({preventScroll:true});
  }
  const mapPaths=new Map();
  function mapRoute(id) {
    if(mapPaths.has(id)) return mapPaths.get(id);
    let from=world.rooms[id].entry;
    const points=[from];
    for(const stop of mainStops(id)) {
      points.push(...museumPath.route(from,stop));
      from=stop;
    }
    const line=points.map(p=>p.x+","+p.z).join(" ");
    mapPaths.set(id,line);
    return line;
  }
  function updateMiniRoute(stop) {
    miniFloor.setStation(stop);
    if(camera) miniFloor.positionLabels(camera,miniScale);
    miniRoute.setAttribute("visibility",stop?"visible":"hidden");
    if(!stop) return;
    if(miniTrail.dataset.room!==roomId) {
      miniTrail.setAttribute("points",mapRoute(roomId));
      miniTrail.dataset.room=roomId;
    }
    miniStop.setAttribute("cx",stop.x);
    miniStop.setAttribute("cy",stop.z);
  }
  const atlas=MuseumAtlas(world,works,{shortName:miniFloor.shortName,visit,station:selectStation,place:toPlace,
    route:mapRoute,active:currentIndex,seen,approach:go,pose:()=>camera});
  function drawMap(opening=false) {
    if(world.rooms[roomId]) atlas.update(roomId,opening);
  }
  function updateArrow(){
    const {x,z,yaw}=camera;
    const heading=yaw*180/Math.PI;
    if(x!==mapX || z!==mapZ || yaw!==mapYaw) {
      // North is -z. Rotate the floor beneath the player so the gaze points up.
      miniWorld.setAttribute("transform","rotate("+heading+") scale("+miniScale+") translate("+(-x)+" "+(-z)+")");
      if(yaw!==mapYaw) {
        miniCompass.setAttribute("transform","rotate("+heading+")");
      }
      miniFloor.positionLabels(camera,miniScale);
      mapX=x;mapZ=z;mapYaw=yaw;
    }
    if(!get("museum-map").hidden) atlas.atCamera(camera);
  }
  function buildPins() {
    pins=[];const layer=get("theme-markers");layer.replaceChildren();
    const add=(point,label,kind,fn,stand)=>{
      const el=button(label,fn,"museum-marker "+kind);el.hidden=true;layer.append(el);pins.push({point,el,kind,stand});
      return el;
    };
    for(const door of world.portals.filter(d=>d.a===roomId || d.b===roomId)) {
      const dest=door.a===roomId?door.b:door.a;
      const b=world.rooms[dest].bounds;
      const dx=door.axis==="x"?Math.sign((b.left+b.right)/2-door.x):0;
      const dz=door.axis==="z"?Math.sign((b.back+b.front)/2-door.z):0;
      const step={x:door.x+dx*.82,z:door.z+dz*.82};
      step.lookAt=[step.x+dx*3,1.65,step.z+dz*3];
      add([door.x,2.25,door.z],"进入"+roomTitle(dest)+" ↗","door",()=>go(step,roomTitle(dest),()=>{}));
    }
    for(const p of world.placements.filter(p=>p.roomId===roomId)) {
      const item=places.get(p.id);if(!item) continue;
      const distance=Math.hypot(p.stand.x-p.x,p.stand.z-p.z)||1;
      const offset=p.scroll?.depth/2 || .25;
      const pt=p.labelPoint || [p.x+(p.stand.x-p.x)/distance*offset,p.scroll?.y || (p.kind==="stele"?.39:p.kind==="leaf"?.87:Math.max(.45,p.y-(p.display?.height||1)/2-.13)),p.z+(p.stand.z-p.z)/distance*offset];
      const marker=add(pt,item.title,"label",event=>{
        routeLevel="place";choose(item);MuseumHUD.show("work",event.currentTarget);
      },p.stand);
      if(!p.supplemental) {
        const hint=MuseumReader.seriesHint(item);
        if(hint) {
          const pages=document.createElement("small");
          pages.className="marker-pages";pages.textContent=hint;
          marker.append(pages);
        }
      }
    }
  }
  let lastOccluderScene=null,lastOccluders=[];
  function project(view,projection) {
    const shown=[];
    const width=viewCanvas.clientWidth,height=viewCanvas.clientHeight;
    for(const pin of pins) {
      const [x,y,z]=pin.point;
      const d=Math.hypot(camera.x-x,camera.z-z);
      const door=pin.kind==="door";
      let visible=!inspection && d<(door?(roomId==="hall"?18:9):4.8);
      let nx,ny;
      if(visible){
        const clip=transformPoint(projection,transformPoint(view,[x,y,z,1]));
        nx=clip[0]/clip[3];ny=clip[1]/clip[3];
        visible=clip[3]>.1&&Math.abs(nx)<.86&&Math.abs(ny)<.85;
        if(visible) {
          const scene=world.sceneFor(camera.x,camera.z);
          if(scene!==lastOccluderScene){lastOccluderScene=scene;lastOccluders=makeOccluders(scene);}
          const stand=pin.stand;
          // Test toward the viewing side of the label, clear of its own glass/frame.
          const ray=stand?[x+(stand.x-x)*.22,y+.16,z+(stand.z-z)*.22]:pin.point;
          visible=!markerOccluded(ray,[camera.x,camera.y,camera.z],lastOccluders);
        }
      }
      pin.el.hidden=true;
      if(visible) shown.push({pin,nx,ny,d});
    }
    const taken=[];
    for(const {pin,nx,ny} of shown.sort((a,b)=>a.d-b.d)){
      if(taken.length>=4) break;
      const el=pin.el;
      if(pin.viewportWidth!==width) {
        el.hidden=false;
        pin.width=el.offsetWidth;pin.height=el.offsetHeight;pin.viewportWidth=width;
        el.hidden=true;
      }
      const x=(nx+1)*width/2,y=(1-ny)*height/2;
      const rect={left:x-pin.width/2,right:x+pin.width/2,top:y-pin.height/2,bottom:y+pin.height/2};
      if(rect.left<2 || rect.right>width-2 || rect.top<2 || rect.bottom>height-2) continue;
      if(taken.some(r=>rect.left<r.right+4 && rect.right>r.left-4 && rect.top<r.bottom+4 && rect.bottom>r.top-4)) continue;
      el.hidden=false;el.style.left=(nx+1)*50+"%";el.style.top=(1-ny)*50+"%";taken.push(rect);
    }
    updateArrow();
  }
  function syncRoom(){
    const next=world.roomAt(camera.x,camera.z);
    if(!next || next===roomId) return;
    roomId=next;routeLevel="show";activeStops=itemsFor(roomId);
    miniFloor.setRoom(roomId);
    updateArrow();
    focusTargets=(world.rooms[roomId]?.placements || []).map(p=>({target:p.lookAt,item:places.get(p.id)}));
    const show=shows.get(roomId);
    document.body.dataset.room=roomId;
    get("return-hall").hidden=roomId==="hall";
    document.querySelector(".lobby-feature").hidden=roomId!=="hall";
    document.body.dataset.roomKind=show?"exhibition":"public";
    if(show) {
      group=show.group;
      const st=activeStops[currentIndex()] || activeStops[0];
      const item=places.get(st?.placements[0]?.id);if(item) choose(item);
    } else {
      if(roomId==="wing-dates") group="年代";
      if(roomId==="wing-scripts") group="书体";
      if(roomId==="wing-artists") group="书家";
    }
    MuseumHUD.close(false);closeRubbingGuide();
    buildPins();renderIndex();repaintPanel();save();
  }
  function tick() {
    if(!ready) return;
    syncRoom();
    if(!journey && !walkPlan && !inspection && !MuseumHUD.open && activeStops.length) {
      const near=activeStops.find(st=>{
        const dist=Math.hypot(st.x-camera.x,st.z-camera.z);
        if(dist>.82 || seen(roomId,st.index)) return false;
        const yaw=direction(camera,...st.lookAt).yaw;
        return Math.abs(angleDelta(camera.yaw,yaw))<1.03;
      });
      if(near) {
        visitedAt(roomId).add(near.index);cursors[roomId]=near.index;routeLevel="stop";
        const item=places.get(near.placements[0]?.id);if(item) choose(item);
        repaintPanel();save();
      }
    }
    if(paused && !journey && !walkPlan && !inspection && !MuseumHUD.open && get("gaze-note").hidden && (held.size || pointerActive()) && focusTargets.length) {
      let best=null, bestScore=Infinity;
      for(const f of focusTargets) {
        if(!f.item) continue;
        const [x,y,z]=f.target, distance=Math.hypot(x-camera.x,z-camera.z);
        if(distance>2.8) continue;
        const gaze=direction(camera,x,y,z), yaw=Math.abs(angleDelta(camera.yaw,gaze.yaw));
        const pitch=Math.abs(gaze.pitch-camera.pitch);
        if(yaw>.40 || pitch>.58) continue;
        const score=distance/3+yaw+pitch*.35;
        if(score<bestScore){bestScore=score;best=f.item;}
      }
      if(best && selected!==best) {routeLevel="place";choose(best);}
    }
    const key=[camera.x,camera.z,camera.yaw,camera.pitch].map(v=>v.toFixed(2)).join(",");
    if(key!==lastSavedPosition){lastSavedPosition=key;save();}
  }
  function pointerActive() {return Boolean(window.museumLook?.active) || viewCanvas.matches(":active");}
  const gazeNote=MuseumGazeNote(viewCanvas.closest(".stage"),get("gaze-note"));
  const gaze=MuseumGaze(world,{
    redraw:()=>render(),
    change(hit) {
      if(!hit) {gazeNote.hide();return;}
      const item=places.get(hit.placement.id);
      if(item!==selected) choose(item);
      gazeNote.show(hit,item,catalog.introductions?.[item.id] || records.get(item.id).text);
    }
  });
  function projectGaze(view,projection) {
    const blocked=!ready || held.size || walkPlan || journey || xrSession || handscrollDrag ||
      rubbingStage>=0 || (inspection && inspection.phase!=="viewing") || sceneInputBlocked();
    gaze.update(roomId,camera,view,projection,viewCanvas.clientWidth,viewCanvas.clientHeight,blocked);
  }
  // Menus and modal readers can open while the WebGL renderer is resting.
  let wakeFrame=0;
  function syncGaze() {
    if(document.hidden || sceneInputBlocked() || rubbingStage>=0) {gaze.reset();return;}
    if(!wakeFrame) wakeFrame=requestAnimationFrame(()=>{wakeFrame=0;render();});
  }
  const overlays=new MutationObserver(syncGaze);
  for(const id of ["catalogue-drawer","museum-dialog","archive-viewer","museum-map","tour-sheet","work-sheet","game-menu","pocket-rubbing"]) {
    overlays.observe(get(id),{attributes:true,attributeFilter:["hidden","open"]});
  }
  document.addEventListener("visibilitychange",syncGaze);
  window.addEventListener("pagehide",gaze.reset);
  function sources() {
    const nodes=[];
    nodes.push(element("p","馆藏共 100 件。64 件按已有非估算尺寸陈列，《石门颂》岩面使用约值，35 件采用保留图像比例的数字阅览屏。"));
    nodes.push(element("p","作品展签区分原书、摹刻与现存拓本，并列本次影像范围。文物尺寸所指的碑身、本幅、单叶、双轴或装裱在展签内注明。"));
    const guide=element("a","策展与实施手册 · 全部动线与平面图");guide.href="策展与实施手册.html";guide.target="_blank";guide.rel="noopener";
    nodes.push(guide,element("br"));
    const audit=element("a","馆藏影像核对 · 逐件查看展位范围与可读图版");
    audit.href="馆藏影像核对.html";audit.target="_blank";audit.rel="noopener";nodes.push(audit,element("br"));
    for(const [name,url] of [["馆藏目录","馆藏图档/馆藏目录.csv"],["图源与授权清单","馆藏图档/图源清单.csv"]]){
      const a=element("a",name);a.href=url;a.download="";nodes.push(a,document.createTextNode("　"));
    }
    nodes.push(element("h3","真实展厅参考"));
    const list=element("ul");
    for(const ref of catalog.references || []) {
      const li=element("li"),a=element("a",ref.title);a.href=ref.url;a.target="_blank";a.rel="noopener";
      li.append(a,document.createTextNode("　"+ref.observation));
      if(ref.source){const source=element("a","馆方出处");source.href=ref.source;source.target="_blank";source.rel="noopener";li.append(document.createTextNode(" "),source);}
      list.append(li);
    }
    nodes.push(list);dialog("策展资料",nodes);
  }
  function exhibitionPlacement(id) {
    const locations=byWork.get(id) || [];
    return locations.find(p=>!p.supplemental && shows.get(p.roomId)?.group==="书家") ||
      locations.find(p=>!p.supplemental) || locations[0];
  }
  function start(resume=true) {
    ready=true;
    get("lobby-link").onclick=()=>visit("hall");
    get("return-hall").onclick=()=>visit("hall");
    get("featured-exhibition").onclick=()=>visit("yan-solo");
    const drawer=get("catalogue-drawer");
    get("catalogue-toggle").onclick=()=>openCatalogue();
    get("catalogue-close").onclick=()=>drawer.close();
    drawer.addEventListener("close",()=>get("catalogue-toggle").setAttribute("aria-expanded",String(drawer.open)));
    drawer.addEventListener("click",e=>{
      if(e.target!==drawer) return;
      const b=drawer.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) drawer.close();
    });
    get("plan-toggle").onclick=()=>mapVisible(get("museum-map").hidden);get("map-close").onclick=()=>mapVisible(false);
    get("sources-toggle").onclick=()=>{MuseumHUD.close();sources();};
    get("browse-art").onclick=()=>showTab(false);get("browse-shows").onclick=()=>showTab(true);
    syncRoom();
    if(resume && retainedSelection?.room===roomId) {
      routeLevel=retainedSelection.level || "place";
      const item=places.get(retainedSelection.placement);
      if(item) {
        choose(item);
        if(item.scroll && retainedScroll?.work===item.id && retainedScroll.placement===item.placementId) {
          const stop=item.stops.find(s=>s.overhead && !s.unroll);
          if(stop) enterInspection(item,stopPose(stop),Boolean(retainedScroll.unroll));
        }
      }
    }
    repaintPanel();
  }
  function recoverScroll(){
    if(!retainedScroll || !inspection || retainedScroll.work!==inspection.exhibit.id) return;
    const last=retainedScroll;retainedScroll=null;
    if(Number.isFinite(last.zoom)) setInspectionHeight(last.zoom);
    if(Number.isFinite(last.offsetX) && Number.isFinite(last.offsetZ)) {
      camera.x=inspection.exhibit.scroll.x+last.offsetX;
      camera.z=inspection.exhibit.scroll.z+last.offsetZ;clampInspectionCenter();
    }
    if(last.unroll && Number.isFinite(last.length)) setHandscrollLength(last.length);
  }
  function routeForScene() {
    const scene=snapshot(),s=scene.selection,route={show:s.room};
    const level=scene.reading ? "place" : s.level;
    if(level==="stop" && s.stop)route.stop=s.stop;
    if(level==="place" && s.placement) {
      route.place=s.placement;route.work=s.work;
      const p=world.rooms[roomId].placements.find(p=>p.id===s.placement);
      const st=itemsFor(roomId)[currentIndex()];
      route.stop=st?.placements.includes(p) || p.supplemental ? st?.id : itemsFor(roomId)[p.stationIndex]?.id;
    }
    const reading=scene.reading;
    if(reading) {
      route.read=reading.work;
      if(reading.roll) {
        route.roll=reading.roll;route.u=Number(reading.u.toFixed(5));
        if(reading.size!=="height")route.size=reading.size;
      } else if(reading.group) {
        route.group=reading.group;route.page=reading.page+1;
      }
    }
    return route;
  }
  function restoreRoute(route,saved) {
    const requested=Object.hasOwn(world.rooms,route.show) ? world.rooms[route.show] : null;
    const work=works.get(route.work || route.read);
    const scope=requested?.placements || [];
    const p=validPlacement(requested,work?.id,route.place) ||
      (work ? scope.find(p=>p.workId===work.id && !p.supplemental) || scope.find(p=>p.workId===work.id) : null) ||
      (!requested && work ? exhibitionPlacement(work.id) : null);
    const room=requested || world.rooms[p?.roomId] || world.rooms.hall;
    const st=itemsFor(room.id).find(s=>s.id===route.stop);
    const actual=p || st?.placements[0];
    const item=places.get(actual?.id);
    // Coordinates from a shared link apply only to the floor plan that produced them.
    // Validate walkability before trusting an externally supplied location.
    if(!saved && route.v===MuseumNavigation.layout && route.p) {
      const [x,z,yaw,pitch]=route.p,pose={x,z,yaw,pitch};
      if(Math.abs(pitch)<=Math.PI/2+.00001 && validGround(pose,room)) {
        saved={pose};
        if(route.lean && item?.scroll) {
          const [offsetX,offsetZ,zoom]=route.lean;
          if(zoom>0)saved.scroll={work:item.id,placement:item.placementId,offsetX,offsetZ,zoom};
        }
      }
    }
    const hasPose=validGround(saved?.pose,room);
    const overlay=get("archive-viewer");
    if(overlay.open) overlay.close();
    for(const id of ["museum-dialog","catalogue-drawer"])if(get(id).open)get(id).close();
    if(!get("museum-map").hidden)mapVisible(false);
    MuseumHUD.close(false);window.museumLook?.exit();closeRubbingGuide();
    held.clear();walkPlan=null;journey=null;inspection=null;groundAnchor=null;
    setHandscrollOpen(false);inspectionUI();get("travel-status").textContent="";
    paused=hasPose ? !!saved.paused : false;
    if(st || p)cursors[room.id]=st?.index ?? p.stationIndex;
    const stationView=st && (!p || (st.placements[0]===p && p.stationIndex!==st.index));
    const anchor=stationView ? st : actual?.stand || room.entry;
    camera=hasPose ? {...saved.pose,y:eyeHeight} : room.id==="hall" ? {...world.start} : stopPose(anchor);
    if(!hasPose && item && route.read===item.id) {
      const stop=passageStop(actual,route);
      if(stop)camera=stopPose(stop);
    }
    syncRoom();
    routeLevel=hasPose && saved.selection?.level || (p?"place":st?"stop":"show");
    if(item)choose(item);
    const sc=hasPose ? saved.scroll : null;
    if(item?.scroll && sc?.placement===item.placementId && sc.work===item.id) {
      groundAnchor={...camera};inspection={phase:"viewing",exhibit:item,zoom:1,stand:{...camera},bent:true,unroll:!!sc.unroll};
      camera=scrollOverheadPose();retainedScroll=sc;recoverScroll();inspectionUI();
    }
    const reading=works.get(route.read);
    if(reading && MuseumReader.available(reading)) {
      const focus={...(saved?.reading?.work===reading.id?saved.reading:{}),...route};
      if(route.page)focus.page=route.page-1;
      MuseumReader.open(item?.id===reading.id ? item : reading,true,focus);
    }
    repaintPanel();render();save();
  }
  return {snapshot,routeForScene,restoreRoute,focusPlacement(){routeLevel="place";},start,tick,project,projectGaze,caption,shortMetadata,metadata,record,slideCaption,recoverScroll,locate,exhibitionPlacement,toPlace,visit,selectStation,interrupt,blocked,
    goToPassage,hasDesk:workId=>Boolean(deskFor(workId)),
    nextWork(){
      const local=world.rooms[roomId]?.placements || [];
      if(!local.length) return;
      const index=local.findIndex(p=>p.id===selected.placementId);
      choose(places.get(local[(index+1)%local.length].id),true);
    },
    initialPose:()=>restored || {...world.start},
    scrollBounds:()=>scrolls.get(roomId)||[],
    get roomId(){return roomId;},get traveling(){return !!journey;}};
};
