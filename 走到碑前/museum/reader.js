"use strict";

window.MuseumReader = (() => {
  const get = id => document.getElementById(id);
  const dialog = get("archive-viewer"), surface = get("archive-surface");
  const image = get("archive-viewer-image"), groupMenu = get("archive-group"), pageMenu = get("archive-page");
  const prev = get("archive-prev"), next = get("archive-next"), zoom = get("archive-zoom");
  const sourceLink = get("archive-viewer-source"), pdfLink = get("archive-viewer-file");
  const rollView=MuseumRollReader(surface), rollChoice=get("archive-roll-choice"), rollSources=get("archive-roll-sources");
  let item, series, current, index, generation = 0, enlarged = false, drag;
  const rollsFor=work=>window.MuseumScrollEditions?.[work.id]?.rolls || [];
  const album=work=>MuseumReaderData.albums.has(work.id);

  function groupForItem(work) {
    const groups = {};
    const edition = window.MuseumEditions?.[work.id], pdf = MuseumReaderData.pdf[work.id];
    const archive = work.archive, shots = archive?.shots || MuseumReaderData.builtins[work.id];
    if (edition?.frames?.length) groups.edition = {...edition, title:edition.title || "馆方图版"};
    if (pdf?.frames.length > 1) groups.pdf = pdf;
    if (shots?.length) groups.stand = {
      title:"展位图像", frames:shots, source:archive?.source || work.credits[0]?.[1],
      credit:archive ? [archive.credit,archive.license].filter(Boolean).join(" · ") : work.credits.slice(0,2).map(c=>c[0]).join(" · ")
    };
    if (pdf?.frames.length === 1) groups.pdf = pdf;
    return groups;
  }
  function toggleSize(on) {
    enlarged = on;
    surface.classList.toggle("enlarged", on);
    zoom.setAttribute("aria-pressed", String(on));
    zoom.textContent = on ? "看全图" : "放大细读";
    if (on) {
      // Start a wide scroll at the right-hand end; vertical leaves start at the top.
      surface.scrollLeft = image.naturalWidth > image.naturalHeight ? surface.scrollWidth : (surface.scrollWidth-surface.clientWidth)/2;
    } else surface.scrollLeft = 0;
    surface.scrollTop = 0;
  }
  function originalFile(file,fragment="") {
    pdfLink.hidden=true;
    pdfLink.removeAttribute("href");
    if(!file)return;
    const openedFor=item;
    MuseumLibrary.originals().then(present=>{
      if(!present || item!==openedFor || !dialog.open)return;
      pdfLink.href=file+fragment;
      pdfLink.hidden=false;
    });
  }
  function showPage() {
    const group = series[current], frame = group.frames[index], ticket = ++generation;
    const count = group.frames.length;
    const turns=album(item) && current!=="stand";
    pageMenu.value = String(index);
    prev.hidden=next.hidden=!turns;
    prev.disabled = index === 0;
    next.disabled = index === count-1;
    get("archive-paging").hidden = count < 2;
    const text = (frame.caption && frame.caption !== "馆藏公布影像") ? frame.caption : "馆藏影像";
    const scope = current === "stand" && index === 0 ? (museum?.slideCaption(item,0) || "") : "";
    const end=group.end, start=group.start || 0, marked=Number.isInteger(end);
    const range=marked ? "正文见第 "+(start+1)+(end===start?"":"–"+(end+1))+" 幅" : "";
    get("archive-body").hidden=!turns || !marked || (index>=start && index<=end);
    get("archive-viewer-scope").textContent = [text,range,scope,frame.credit || group.credit].filter(Boolean).join("　·　");
    const official = current === "edition", recordSource = official ? group.source : (frame.source || group.source);
    sourceLink.hidden = !recordSource;
    sourceLink.textContent = official ? "馆藏记录" : frame.source ? "图版出处" : "来源记录";
    if (recordSource) sourceLink.href = recordSource;
    const childLink=get("archive-child-record");
    childLink.hidden=!frame.record;
    if (frame.record) childLink.href=frame.record;
    const originalUrl = get("archive-original-url");
    originalUrl.hidden = !official || !frame.source || frame.source === recordSource;
    if (!originalUrl.hidden) originalUrl.href = frame.source;
    const pdf = MuseumReaderData.pdf[item.id], file = pdf?.file || item.archive?.localPdf;
    originalFile(file, current === "pdf" ? "#page=" + frame.page : "");
    image.alt = item.title + "，" + text;
    image.hidden = true;
    get("archive-error").hidden = true;
    zoom.disabled = true;
    toggleSize(false);
    image.onload = () => {
      if(ticket !== generation) return;
      image.hidden = false;
      surface.style.setProperty("--paper-width", image.naturalWidth + "px");
      zoom.disabled = false;
    };
    const unavailable = () => {
      if (ticket !== generation) return;
      image.hidden = true;get("archive-error").hidden = false;
    };
    const bundled = () => {
      if (ticket !== generation) return;
      if (!frame.key) { unavailable(); return; }
      image.onerror = unavailable;
      MuseumAssets.url(frame.key).then(data => {
        if (ticket === generation) image.src=data;
      }).catch(unavailable);
    };
    image.onerror = bundled;
    if (MuseumLibrary.isOriginal(frame.local)) {
      MuseumLibrary.originals().then(present=>{
        if(ticket!==generation)return;
        if(present)image.src=frame.local;
        else bundled();
      });
    } else if (frame.local) image.src = frame.local;
    else bundled();
  }
  function activate(name, page) {
    current = name;
    const frames = series[name].frames;
    const turns=album(item) && name!=="stand";
    pageMenu.setAttribute("aria-label",turns?"选择册页":"选择影像资料");
    index = Math.min(frames.length-1, Math.max(0, Number.isInteger(page) ? page : (series[name].start || 0)));
    groupMenu.value = name;
    pageMenu.replaceChildren(...frames.map((frame,i) => {
      const label = frame.caption && frame.caption !== "馆藏公布影像" ? " · " + frame.caption : "";
      const reference=label ? frame.caption : "馆藏影像 "+(i+1);
      return new Option(turns ? (i+1)+" / "+frames.length+label : reference,String(i));
    }));
    showPage();
  }
  function showRoll(focus) {
    const data=rollsFor(item)[Number(rollChoice.value)||0];
    generation++;
    current="roll";enlarged=false;drag=null;
    image.onload=image.onerror=null;image.hidden=true;
    surface.classList.remove("enlarged","dragging");
    groupMenu.hidden=get("archive-paging").hidden=get("archive-body").hidden=true;
    get("archive-child-record").hidden=get("archive-original-url").hidden=true;
    get("archive-viewer-scope").textContent=[data.scope,data.credit].filter(Boolean).join("　·　");
    const url=data.source || series.edition?.source || series.stand?.source;
    sourceLink.textContent="馆藏出处";sourceLink.hidden=!url;
    if(url) sourceLink.href=url;
    const file=MuseumReaderData.pdf[item.id]?.file || item.archive?.localPdf;
    originalFile(file);
    rollSources.open=false;rollSources.hidden=false;
    get("archive-roll-originals").replaceChildren();
    surface.setAttribute("aria-label","连续手卷，从右向左读。可拖动卷面、滑动位置标尺或按左右方向键。");
    rollView.open(data,focus);
  }
  rollSources.addEventListener("toggle",async()=>{
    const list=get("archive-roll-originals");
    if(!rollSources.open || !rollView.active || list.childElementCount) return;
    const roll=rollsFor(item)[Number(rollChoice.value)||0];
    const ticket=generation;
    const hasOriginals=await MuseumLibrary.originals();
    if(ticket!==generation || !rollSources.open || !rollView.active || list.childElementCount)return;
    const used=new Set(roll.parts || []);
    const all=new Map(Object.values(series).flatMap(group=>group.frames.map(fr=>[fr.local,fr])));
    function addSection(title,frames) {
      frames=frames.filter(fr=>!MuseumLibrary.isOriginal(fr.local) || hasOriginals || fr.source);
      if(!frames.length) return;
      const section=document.createElement("div"),heading=document.createElement("strong");
      heading.textContent=title;section.append(heading);
      for(const [i,fr] of frames.entries()) {
        const link=document.createElement("a");
        link.textContent=fr.caption && fr.caption!=="馆藏公布影像" ? fr.caption : "原图 "+(i+1);
        link.href=MuseumLibrary.isOriginal(fr.local) && !hasOriginals ? fr.source : fr.local || fr.source;link.target="_blank";link.rel="noopener";section.append(link);
      }
      list.append(section);
    }
    if(used.size) addSection("卷面所据影像",[...used].map(local=>all.get(local) || {local}));
    for(const [name,group] of Object.entries(series)) {
      if(name==="pdf") continue;
      addSection(name==="edition"?"馆方参考影像":"展位与参考影像",
        group.frames.filter(fr=>(fr.local || fr.source) && !used.has(fr.local)));
    }
  });
  function open(work, fromInventory=false, focus=null) {
    MuseumPassageComparison.setWork(work.id);
    item=work;series=groupForItem(work);
    const names=Object.keys(series);
    const rolls=rollsFor(work);
    if(!names.length && !rolls.length) return;
    get("archive-viewer-title").textContent=work.title;
    get("archive-locate").hidden=!fromInventory;
    get("archive-go-to-passage").hidden=!rolls.length || !museum.hasDesk(work.id);
    if(!dialog.open) dialog.showModal();
    rollChoice.replaceChildren(...rolls.map((r,i)=>new Option(r.title,String(i))));
    rollChoice.hidden=rolls.length<2;
    if(rolls.length) {
      const rollNumber=Number.isInteger(focus?.roll) ? focus.roll : 1;
      rollChoice.value=String(Math.max(0,Math.min(rolls.length-1,rollNumber-1)));
      showRoll(focus);return;
    }
    rollView.close();
    rollSources.open=false;rollSources.hidden=true;
    surface.setAttribute("aria-label","馆藏影像，可在放大后拖移或滚动");
    groupMenu.replaceChildren(...names.map(name=>{
      const otherPhotos=name==="edition" && !album(work) && series[name].kind!=="study";
      return new Option(otherPhotos?"馆方对照影像":series[name].title,name);
    }));
    groupMenu.hidden=names.length<2;
    const study=(work.studyScreen || work.studyIndex>0) && series.stand;
    const main=album(work) || series.edition?.kind==="study" || !series.stand ? names[0] : "stand";
    const group=focus?.group && Object.hasOwn(series,focus.group) ? focus.group : study ? "stand" : main;
    activate(group,Number.isInteger(focus?.page) ? focus.page : study ? work.studyIndex : undefined);
  }
  function label(work) {
    const rolls=rollsFor(work),edition=window.MuseumEditions?.[work.id];
    if(rolls.length) return "查看卷面原图";
    if(work.studyScreen || work.studyIndex>0) return "查看对读影像";
    if(album(work)) return "翻阅册页";
    if (edition?.kind==="study") return "看合照与左右分幅";
    return "放大看图";
  }
  function seriesHint(work) {
    const edition=window.MuseumEditions?.[work.id];
    if(rollsFor(work).length) return "展卷";
    if(album(work)) return "册页";
    if (edition?.kind==="study") return "看合幅";
    return "";
  }
  function step(by) {
    if (!series || !album(item) || current==="stand" || rollView.active) return;
    const n=index+by;
    if(n<0 || n>=series[current].frames.length) return;
    index=n;showPage();
  }
  groupMenu.addEventListener("change",()=>activate(groupMenu.value));
  rollChoice.addEventListener("change",()=>showRoll());
  pageMenu.addEventListener("change",()=>{index=Number(pageMenu.value);showPage();});
  prev.addEventListener("click",()=>step(-1)); next.addEventListener("click",()=>step(1));
  get("archive-body").addEventListener("click",()=>{index=series[current].start || 0;showPage();});
  get("archive-go-to-passage").addEventListener("click",()=>{
    const focus=state();
    if(!focus?.roll) return;
    window.museumNavigation.afterReaderClose(()=>museum.goToPassage(focus.work,focus));
    dialog.close();
  });
  get("archive-locate").addEventListener("click",()=>{const work=item;window.museumNavigation.afterReaderClose(()=>museum.locate(work));dialog.close();});
  zoom.addEventListener("click",()=>{if(rollView.active) rollView.toggleOverview();else toggleSize(!enlarged);});
  get("archive-viewer-close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{if(dialog.open) return;generation++;rollView.close();surface.classList.remove("dragging");drag=null;window.museumNavigation?.readerClosed();});
  dialog.addEventListener("keydown",event=>{
    if(["SELECT","INPUT","SUMMARY"].includes(event.target.tagName)) return;
    if(rollView.active) {rollView.key(event);return;}
    if(!album(item) || current==="stand") return;
    if(event.key==="PageDown" || event.key==="PageUp"){
      event.preventDefault();step(event.key==="PageDown"?1:-1);
    }
  });
  surface.addEventListener("pointerdown",event=>{
    if(!(rollView.canDrag || enlarged) || event.pointerType!=="mouse" || event.button!==0) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:surface.scrollLeft,top:surface.scrollTop};
    surface.setPointerCapture(event.pointerId);surface.classList.add("dragging");
    event.preventDefault();
  });
  surface.addEventListener("pointermove",event=>{
    if(drag?.id!==event.pointerId) return;
    surface.scrollLeft=drag.left+drag.x-event.clientX;
    surface.scrollTop=drag.top+drag.y-event.clientY;
  });
  surface.addEventListener("lostpointercapture",()=>{drag=null;surface.classList.remove("dragging");});
  function state() {
    if(!dialog.open || !item) return null;
    const focus=rollView.active ? {roll:Number(rollChoice.value)+1,...rollView.visibleFocus()} : {group:current,page:index};
    return {work:item.id,...focus};
  }
  let updateTimer=0;
  function rememberReading() {
    clearTimeout(updateTimer);
    updateTimer=setTimeout(()=>{if(dialog.open)window.museumNavigation?.remember();},220);
  }
  dialog.addEventListener("change",rememberReading);
  dialog.addEventListener("click",rememberReading);
  surface.addEventListener("scroll",rememberReading,{passive:true});
  return {open,label,seriesHint,state,available:work=>Boolean(rollsFor(work).length || work.archive?.shots?.length || MuseumReaderData.builtins[work.id] || window.MuseumEditions?.[work.id]),
    retry(){if(dialog.open) {if(rollView.active) showRoll(state());else showPage();}}};
})();
