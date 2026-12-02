"use strict";

// A handscroll is one image plane. Its photographic tiles share the same
// origin, so changing the visible portion never changes the writing's scale.
window.MuseumRollReader = function makeRollReader(surface) {
  const get = id => document.getElementById(id);
  const strip=get("archive-roll-strip"), overview=get("archive-roll-overview"), layer=get("archive-roll-tiles");
  const position=get("archive-roll-position"), track=get("archive-roll-track"), detail=get("archive-roll-detail"), zoom=get("archive-zoom");
  let roll=null, size="height", progress=0, savedProgress=0, previousSize="height", frame=0;
  const rendered=new Map();
  // At the scan edges, or when the whole sheet fits, the viewport cannot
  // physically center every glyph. Retain the chosen glyph until a real pan.
  let anchorU=null,anchorLeft=0;

  const travel=()=>Math.max(0,surface.scrollWidth-surface.clientWidth);
  const clamp=value=>Math.min(1,Math.max(0,value));
  function syncViewport() {
    frame=0;
    if(!roll) return;
    if(anchorU!==null && Math.abs(surface.scrollLeft-anchorLeft)>1)anchorU=null;
    const span=travel();
    if(size!=="overview") progress=span?clamp(1-surface.scrollLeft/span):0;
    track.value=String(Math.round(progress*1000));
    track.setAttribute("aria-valuetext",progress<.001?"卷首":progress>.999?"卷尾":"自卷首 "+Math.round(progress*100)+"%");
    track.disabled=!span;
    const scale=strip.offsetWidth/roll.width, margin=surface.clientWidth*.6;
    const left=(surface.scrollLeft-margin)/scale, right=(surface.scrollLeft+surface.clientWidth+margin)/scale;
    for(const tile of roll.tiles || []) {
      const visible=size!=="overview" && tile.x+tile.width>left && tile.x<right;
      if(!visible && rendered.has(tile)) {
        rendered.get(tile).remove();rendered.delete(tile);
      } else if(visible && !rendered.has(tile)) {
        const img=new Image();
        img.alt="";img.draggable=false;img.decoding="async";
        // Use shared pixel boundaries at this CSS scale to avoid rounded seams.
        const x=Math.round(tile.x*scale),end=Math.round((tile.x+tile.width)*scale);
        img.style.left=x+"px";img.style.width=(end-x)+"px";
        img.src=tile.local;img.onerror=()=>{img.hidden=true;};
        layer.append(img);rendered.set(tile,img);
      }
    }
  }
  function requestSync() { if(roll && !frame) frame=requestAnimationFrame(syncViewport); }
  function seek(fraction) {
    anchorU=null;progress=clamp(fraction);
    surface.scrollLeft=(1-progress)*travel();
    syncViewport();
  }
  function resize(at=progress) {
    if(!roll || surface.clientWidth<1 || surface.clientHeight<1) return;
    const keep=size==="overview" ? null : anchorU;
    const heightScale=Math.max(1,surface.clientHeight-14)/roll.height;
    let scale=heightScale;
    if(size==="overview") scale=Math.min(heightScale, Math.max(1,surface.clientWidth-14)/roll.width);
    if(size==="detail") scale=Math.max(heightScale*1.8,1);
    strip.style.width=Math.max(1,Math.round(roll.width*scale))+"px";
    strip.style.height=Math.max(1,Math.round(roll.height*scale))+"px";
    strip.style.marginTop=Math.max(0,Math.floor((surface.clientHeight-strip.offsetHeight)/2))+"px";
    // Update existing nodes too when a zoom change crosses a tile boundary.
    for(const [tile,img] of rendered) {
      const ratio=strip.offsetWidth/roll.width, x=Math.round(tile.x*ratio);
      img.style.left=x+"px";img.style.width=(Math.round((tile.x+tile.width)*ratio)-x)+"px";
    }
    surface.scrollTop=Math.max(0,(strip.offsetHeight-surface.clientHeight)/2);
    seek(at);
    if(keep!==null)centerAt(keep);
  }
  function setSize(value,at=progress) {
    size=value;
    zoom.textContent=size==="overview"?"返回展读":"看全貌";
    zoom.setAttribute("aria-pressed",String(size==="overview"));
    detail.textContent=size==="detail"?"适合卷高":"放大细读";
    detail.setAttribute("aria-pressed",String(size==="detail"));
    surface.dataset.rollSize=size;
    resize(at);
  }
  function close() {
    roll=null;anchorU=null;
    cancelAnimationFrame(frame);frame=0;
    layer.replaceChildren();rendered.clear();
    strip.hidden=position.hidden=detail.hidden=true;
    overview.onload=overview.onerror=null;overview.removeAttribute("src");
    surface.classList.remove("roll-view");delete surface.dataset.rollSize;
  }
  function visibleFocus() {
    if (!roll) return null;
    if (size === "overview") return {u:savedCenter,size};
    if(anchorU!==null && Math.abs(surface.scrollLeft-anchorLeft)<=1)return {u:anchorU,size};
    const edge=strip.getBoundingClientRect(),viewport=surface.getBoundingClientRect();
    const u=clamp((viewport.left+surface.clientLeft+surface.clientWidth/2-edge.left)/Math.max(1,edge.width));
    return {u,size};
  }
  let savedCenter=.5;
  function centerAt(u) {
    anchorU=clamp(u);
    surface.scrollLeft=anchorU*strip.offsetWidth-surface.clientWidth/2;
    anchorLeft=surface.scrollLeft;
    syncViewport();
  }
  function open(data,focus) {
    close();roll=data;progress=savedProgress=0;previousSize="height";
    surface.classList.add("roll-view");
    strip.hidden=position.hidden=detail.hidden=false;
    overview.alt=data.title;
    overview.onerror=()=>{if(roll===data) get("archive-error").hidden=false;};
    overview.src=data.overview;
    get("archive-error").hidden=true;
    zoom.disabled=false;
    const mode=focus?.size;
    setSize(mode==="detail"?"detail":"height",0);
    if(Number.isFinite(focus?.u)) {
      centerAt(focus.u);
      if(mode==="overview")toggleOverview();
    } else if(Number.isFinite(data.startX) && travel()>0) {
      surface.scrollLeft=data.startX*strip.offsetWidth/data.width-surface.clientWidth;
      syncViewport();
    }
  }
  function toggleOverview() {
    if(size==="overview") {setSize(previousSize,savedProgress);centerAt(savedCenter);return;}
    previousSize=size;savedCenter=visibleFocus().u;savedProgress=progress;setSize("overview",0);
  }
  function goTo(fraction) {
    if(size==="overview") setSize(previousSize,fraction);
    else seek(fraction);
  }
  function key(event) {
    if(!roll || event.altKey || event.metaKey || event.ctrlKey) return false;
    if(event.key==="Home") goTo(0);
    else if(event.key==="End") goTo(1);
    else {
      const direction={ArrowLeft:-1,ArrowRight:1,PageDown:-1,PageUp:1}[event.key];
      if(!direction)return false;
      if(size==="overview") setSize(previousSize,savedProgress);
      surface.scrollLeft+=direction*surface.clientWidth*(event.key.startsWith("Page") ? .75 : .14);
      syncViewport();
    }
    event.preventDefault();return true;
  }
  get("archive-roll-start").addEventListener("click",()=>goTo(0));
  get("archive-roll-end").addEventListener("click",()=>goTo(1));
  track.addEventListener("input",()=>goTo(Number(track.value)/1000));
  detail.addEventListener("click",()=>{
    const u=visibleFocus().u;
    setSize(size==="detail"?"height":"detail");centerAt(u);
  });
  strip.addEventListener("click",event=>{
    if(size!=="overview") return;
    const b=strip.getBoundingClientRect(), x=clamp((event.clientX-b.left)/b.width);
    setSize(previousSize);centerAt(x);
  });
  surface.addEventListener("scroll",requestSync,{passive:true});
  surface.addEventListener("wheel",event=>{
    if(!roll || size==="overview" || !travel() || surface.scrollHeight>surface.clientHeight+2 ||
      event.ctrlKey || event.shiftKey || Math.abs(event.deltaX)>=Math.abs(event.deltaY)) return;
    event.preventDefault();
    const unit=event.deltaMode===1?18:event.deltaMode===2?surface.clientWidth:1;
    surface.scrollLeft-=event.deltaY*unit;
  },{passive:false});
  new ResizeObserver(()=>{if(roll) resize();}).observe(surface);
  return {open,close,key,toggleOverview,visibleFocus,get active(){return !!roll;},get canDrag(){return !!roll && size!=="overview";}};
};
