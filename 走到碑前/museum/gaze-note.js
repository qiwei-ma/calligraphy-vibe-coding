"use strict";

// Position the label in canvas CSS pixels. The stage and canvas share a top-left origin.
window.MuseumGazeNote = function makeGazeNote(stage, note) {
  const title=note.querySelector("#gaze-title"), meta=note.querySelector("#gaze-meta"), caption=note.querySelector("#gaze-caption");
  const hud=".masthead,.game-nav,#plan-toggle,.game-dock,.walk-pad,.stage-top,#message,#scroll-overhead,#stone-walkthrough,#inspection-controls,#handscroll-controls,#handscroll-handle,#travel-status:not(:empty),.museum-marker:not([hidden])";
  let lastId=null;

  function hide() {
    note.hidden=true;
    stage.removeAttribute("data-gaze-shelf");
    stage.style.removeProperty("--gaze-shelf-height");
    lastId=null;
  }
  function putInShelf() {
    note.removeAttribute("data-narrow");
    note.style.removeProperty("left");
    note.style.removeProperty("top");
    stage.setAttribute("data-gaze-shelf","");
    const height=note.offsetHeight+"px";
    if(stage.style.getPropertyValue("--gaze-shelf-height")!==height) stage.style.setProperty("--gaze-shelf-height",height);
  }
  function findSpot(art,obstacles,width,height) {
    const edge=10, gap=9, limitX=stage.clientWidth-width-edge, limitY=stage.clientHeight-height-edge;
    if(limitX<edge || limitY<edge) return null;
    const xs=[edge,limitX,art.left,art.right-width], ys=[edge,limitY,art.top,art.bottom-height];
    const blocked=[art,...obstacles];
    // The edge of each occupied rectangle is a possible start of clear space.
    for(const b of blocked) {
      xs.push(b.left-width-gap,b.right+gap);
      ys.push(b.top-height-gap,b.bottom+gap);
    }
    const clip=(pos,limit)=>Math.max(edge, Math.min(limit, Math.round(pos)));
    const lefts=new Set(xs.map(x=>clip(x,limitX))), tops=new Set(ys.map(y=>clip(y,limitY)));
    let best=null, bestScore=Infinity;
    for(const x of lefts) for(const y of tops) {
      if(blocked.some(b=>x<b.right+gap && x+width>b.left-gap && y<b.bottom+gap && y+height>b.top-gap)) continue;
      const dx=Math.max(0,art.left-x-width,x-art.right), dy=Math.max(0,art.top-y-height,y-art.bottom);
      const below=y>=art.bottom, side=x>=art.right || x+width<=art.left;
      const alignment=side?Math.abs(y+height/2-(art.top+art.bottom)/2):Math.abs(x-art.left);
      const score=Math.hypot(dx,dy) + .22*alignment + (below?0:side?3:12);
      if(score<bestScore) {best={x,y};bestScore=score;}
    }
    return best;
  }
  function show(hit,work,introduction) {
    const id=hit.placement.id, same=id===lastId;
    if(!same) {
      stage.removeAttribute("data-gaze-shelf");
      note.removeAttribute("data-narrow");
      title.textContent=work.title;
      meta.textContent=[work.era,work.script,work.studyScreen?"对读图":""].filter(Boolean).join(" · ");
      const shot=work.archive?.shots[work.studyIndex || 0];
      const specific=work.studyScreen && work.studyIndex>0 && shot?.caption!=="馆藏公布影像" ? shot?.caption : "";
      const summary=introduction || MuseumCoverage.get(work).scene;
      caption.textContent=specific ? "此处为"+specific+"。"+summary : summary;
      lastId=id;
    }
    note.hidden=false;
    if(same && stage.hasAttribute("data-gaze-shelf")) {
      putInShelf();return;
    }
    stage.removeAttribute("data-gaze-shelf");
    const obstacles=[];
    for(const el of stage.querySelectorAll(hud)) {
      if(el.hidden) continue;
      const r=el.getBoundingClientRect();
      if(r.width && r.height && getComputedStyle(el).visibility!=="hidden") obstacles.push(r);
    }
    // Leave some of the silk surround, stone base or picture frame visible too.
    const picture=hit.rect;
    const padX=Math.min(27,(picture.right-picture.left)*.08);
    const scroll=Boolean(hit.placement.scroll);
    const padY=Math.min(scroll ? 48 : 28,(picture.bottom-picture.top)*(scroll ? .32 : .10));
    const surround={left:picture.left-padX,right:picture.right+padX,top:picture.top-padY,bottom:picture.bottom+padY};
    for(const narrow of [false,true]) {
      note.toggleAttribute("data-narrow",narrow);
      const fit=findSpot(surround,obstacles,note.offsetWidth,note.offsetHeight);
      if(fit) {
        note.style.left=fit.x+"px";note.style.top=fit.y+"px";return;
      }
    }
    // At macro distance the work can fill every corner. Give text its own row
    // outside the resized WebGL viewport, keeping both the image and controls usable.
    putInShelf();
  }
  return {show,hide};
};
