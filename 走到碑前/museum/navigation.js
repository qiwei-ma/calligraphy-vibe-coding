"use strict";

window.MuseumNavigation = (() => {
  // Version 1 saved array offsets. Keep this table unchanged when curating new routes.
  const originalStops = {
    "timeline": ["san-shi-pan", "yishan", "shimen", "xuan-shi-biao-daguan", "zhi-yong", "jiuhua", "hanshi", "dan-ba", "zhu", "wu-chang-shuo-lin-shi-gu", "tian-fa-shen-chen"],
    "qin-han": ["san-shi-pan", "shi-gu-wen", "lang-ya-tai", "shimen", "tai-shan-ke-shi", "li-hua-shan"],
    "wei-sui": ["xuan-shi-biao-daguan", "tian-fa-shen-chen", "boyuan", "zhang", "zhi-yong", "suojing-yueyitie", "yuan-ju"],
    "tang": ["stele-front", "stele-back", "jiu-cheng", "jizhi", "yan-ta", "huairen-shengjiao"],
    "song": ["tumu", "hanshi", "shusu", "wuju-letter", "meng-ying-shi-ba-ti", "lanting-dingwu"],
    "yuan": ["dan-ba", "xianyu-qi-jue", "miao-yan"],
    "ming": ["qing-jing", "xu-wei-qiuxing", "zhu", "wangduo-qingliang", "dong-songmasters", "dong-qichang-caoshi"],
    "qing": ["zhao-zhi-qian-five", "wu-rang-zhi-nan-shan", "li-yu-yue", "wu-chang-shuo-lin-shi-gu", "wu-rang-zhi-five", "li-gui-fu"],
    "five-scripts": ["yishan", "li-li-qi", "jiu-cheng", "hanshi", "zhu"],
    "seal": ["san-shi-pan", "yuan-an-bei", "shi-gu-wen", "wu-rang-zhi-five", "bi-luo-bei"],
    "clerical": ["yuan-an-bei", "shimen", "li-li-qi", "li-xi-xia", "li-shi-chen", "li-jin-nong"],
    "regular": ["yuan-ju", "zhang", "jiu-cheng", "le-yi", "kong-miao"],
    "running": ["boyuan", "jizhi", "hanshi", "songfeng", "zhanghan", "he-shaoji-couplet"],
    "cursive": ["lu-ji-pingfu", "wang-xizhi-yuanhuantie", "sun-shupu", "zhu", "zhang-xu-gushi-sitie-detail", "wang-duo-caozhongtang"],
    "yan-solo": ["duo-bao", "yan", "jizhi", "zhengzuo", "liuzhongshi"],
    "zhao-solo": ["dan-ba", "miao-yan", "zhao-mengfu-qianziwen"],
    "huang-solo": ["huang-tingjian-zhushangzuo", "songfeng", "huang-tingjian-libai-shi", "hanshan-pang"],
    "wang-lineage": ["lanting-shenlong", "wang-xizhi-yuanhuantie", "wang-xizhi-shiqitie", "huairen-shengjiao", "pingan-heru-fengju"],
    "song-masters": ["hanshi", "songfeng", "dong-songmasters", "su-qianchibi"],
    "ou-yan-liu": ["jiu-cheng", "yan-miao", "xuan-mi", "huang-fu", "shen-ce"]
  };
  const layout = 4;
  const keys = ["show","stop","place","work","read","roll","u","page","group","size","v","p","lean"];
  function parse(hash) {
    const query = new URLSearchParams(hash.replace(/^#/,""));
    const result = {};
    for (const key of keys) {
      const value = query.get(key);
      if (value == null || value === "") continue;
      if (key === "u") {
        const n = Number(value);
        if (Number.isFinite(n) && n >= 0 && n <= 1) result.u = n;
      } else if (key === "p" || key === "lean") {
        const parts=value.split(",");
        if(parts.length===(key==="p"?4:3) && parts.every(p=>p.trim() && Number.isFinite(Number(p)))) result[key]=parts.map(Number);
      } else if(key==="group") {
        if(["edition","pdf","stand"].includes(value)) result.group=value;
      } else if(key==="size") {
        if(["overview","height","detail"].includes(value)) result.size=value;
      } else if (key === "roll" || key === "page" || key==="v") {
        const n = Number(value);
        if (Number.isSafeInteger(n) && n > 0) result[key] = n;
      } else result[key] = value;
    }
    return result;
  }
  function serialize(route) {
    const query = new URLSearchParams();
    for (const k of keys) if (route[k] != null) query.set(k,String(route[k]));
    return query.size ? "#" + query : "";
  }
  function stopFromSave(version,room,value) {
    if (version === 2 && typeof value === "string") return value;
    if (version === 1 && Number.isInteger(value)) return originalStops[room]?.[value];
  }
  function placementFromSave(version,room,id) {
    if(version !== 1 || typeof id !== "string") return id;
    const parts = id.split(".");
    if(parts.length !== 4 || parts[0] !== room || !/^\d+$/.test(parts[1])) return id;
    const stop = originalStops[room]?.[Number(parts[1])];
    return stop ? [room,stop,parts[3]].join(".") : null;
  }
  function photographedRange(mount,roll) {
    return {
      left:mount.x + roll.offset - roll.length/2 + (roll.scale.imageOffset ?? 0),
      width:roll.scale.imageWidth ?? roll.length
    };
  }
  // The reading side of each fixed desk has a walkable aisle parallel to its photograph.
  function passageAnchor(mount,focus) {
    if(!mount?.fixed || !focus || !Number.isFinite(focus.u) || focus.u<0 || focus.u>1) return null;
    const roll=mount.rolls[(focus.roll ?? 1)-1];
    if(!roll) return null;
    const {left,width}=photographedRange(mount,roll);
    if(!(width>0)) return null;
    const x=left+focus.u*width;
    return {x,z:mount.z+mount.caseDepth/2+.65,lookAt:[x,mount.y,mount.z]};
  }
  // Convert the camera's sightline on a physical desk into the same image UVs
  // as the geometry. Silk outside a scan and the gap between two rolls are
  // resolved to the nearest photographed edge, never stretched across it.
  function paperFocus(mount,eye) {
    if (!mount?.fixed || !eye || !mount.rolls.length) return null;
    let x = eye.x;
    const downward = -Math.sin(eye.pitch);
    if (downward > .02) {
      const t = (eye.y - mount.y) / downward;
      const z = eye.z - t*Math.cos(eye.yaw)*Math.cos(eye.pitch);
      if (t >= 0 && Math.abs(z-mount.z) <= mount.caseDepth/2+.025) {
        x = eye.x - t*Math.sin(eye.yaw)*Math.cos(eye.pitch);
      }
    }
    let nearest = Infinity, focus = null;
    mount.rolls.forEach((roll,i) => {
      const {left,width}=photographedRange(mount,roll);
      if (!(width > 0)) return;
      const clamped = Math.min(left+width,Math.max(left,x));
      const distance = Math.abs(x-clamped);
      if (distance < nearest) {
        nearest = distance;
        focus = {roll:i+1,u:Math.round((clamped-left)/width*100000)/100000};
      }
    });
    return focus;
  }
  // Copying has finer precision than the navigation bar, which changes only at destinations.
  function sharedPosition(href,route,snapshot) {
    const out={...route};
    const pose=snapshot.pose,scroll=snapshot.scroll;
    const precision=n=>Number(n.toFixed(5));
    if(pose && [pose.x,pose.z,pose.yaw,pose.pitch].every(Number.isFinite)) {
      out.v=layout;
      out.p=[pose.x,pose.z,pose.yaw,pose.pitch].map(precision);
      if(scroll && [scroll.offsetX,scroll.offsetZ,scroll.zoom].every(Number.isFinite)) {
        out.lean=[scroll.offsetX,scroll.offsetZ,scroll.zoom].map(precision);
      }
    }
    const url=new URL(href),hash=serialize(out);
    const online=["https:","http:"].includes(url.protocol);
    return {online,text:online ? url.origin+url.pathname+hash : hash};
  }
  function installShare(host,getPosition) {
    const doc=host.document,dialog=doc.getElementById("position-share");
    const value=doc.getElementById("position-share-value"),status=doc.getElementById("position-share-status");
    const help=doc.getElementById("position-share-help");
    let request=0;
    async function copy() {
      const id=++request;
      value.focus();value.select();
      try {
        await host.navigator.clipboard.writeText(value.value);
        if(id===request) status.textContent="已复制";
      } catch {
        if(id===request) status.textContent="已选中文字，可按 Ctrl+C、⌘C 或使用系统复制。";
      }
    }
    const share=()=>{
      const target=getPosition();
      value.value=target.text;
      help.textContent=target.online?"打开此链接可回到这个位置。":"对方打开同一版离线展馆后，将地址中从 # 开始的部分替换为下方内容。";
      status.textContent="";
      if(!dialog.open)dialog.showModal();
      copy();
    };
    doc.querySelectorAll("[data-share-position]").forEach(el=>el.addEventListener("click",share));
    doc.getElementById("position-share-copy").addEventListener("click",copy);
    doc.getElementById("position-share-close").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("close",()=>{request++;});
  }
  function historyController(host, adapter) {
    let applying=false, handledHash=null, readerOrigin=false, afterClosing=null;
    let closingComparison=false;
    const comparison=host.MuseumPassageComparison;
    const own = () => {
      const entry=host.history.state?.museum;
      return entry?.layout === layout && entry.hash === host.location.hash ? entry : null;
    };
    function write(method,route,origin=readerOrigin) {
      const hash = serialize(route);
      const state = {museum:{layout,hash,snapshot:adapter.snapshot(),readerOrigin:origin}};
      if(route.read && comparison?.selected && own()?.comparison) state.museum.comparison=comparison.selected;
      try {
        host.history[method](state,"",hash || host.location.pathname + host.location.search);
      } catch {
        // Some local-file contexts reject URL changes but allow same-URL state.
        // Keep current pose usable even when the address bar is read-only.
        try {host.history.replaceState({museum:{...state.museum,hash:host.location.hash}},"");} catch {}
      }
      handledHash = host.location.hash;
    }
    function remember() {
      if(applying || adapter.traveling()) return;
      const route = adapter.current();
      if (host.location.hash && !handledHash) return;
      write("replaceState",route);
    }
    function sceneChanged() {
      if(applying) return;
      const route=adapter.current();
      readerOrigin=false;
      write(serialize(route)===host.location.hash?"replaceState":"pushState",route);
    }
    function openReader(work,fromInventory,focus) {
      remember();
      adapter.openReader(work,fromInventory,focus);
      readerOrigin=true;
      write("pushState",adapter.current(),true);
    }
    function openComparison(version) {
      if(comparison.selected) return;
      remember();
      const entry=own();
      if(!comparison.show(version) || !entry) return;
      // One modal step at exactly the same reading position, including on file://.
      // Changing editions inside this comparison replaces its state.
      try { host.history.pushState({museum:{...entry,comparison:version}},""); } catch {}
    }
    function closeComparison() {
      if(closingComparison || !comparison.selected) return;
      if(own()?.comparison) {
        closingComparison=true;
        host.history.back();
      } else comparison.hide();
    }
    function finishClosing() {
      const callback=afterClosing;
      afterClosing=null;
      callback?.();
    }
    function readerClosed() {
      if(applying) return;
      if(!parse(host.location.hash).read) {
        // A file viewer can reject URL changes while still allowing the modal to open.
        readerOrigin=false;
        finishClosing();
        return;
      }
      if(readerOrigin && own()?.readerOrigin) {
        host.history.back();
      } else {
        readerOrigin=false;
        write("replaceState",adapter.current(),false);
        finishClosing();
      }
    }
    function apply(initial=false) {
      const entry=own(), route=parse(host.location.hash);
      const sameReaderLayer=!initial && route.read && (entry?.comparison || comparison?.selected)
        && entry?.hash===serialize(adapter.current());
      handledHash=host.location.hash;
      closingComparison=false;
      applying=true;
      try {
        readerOrigin=entry?.readerOrigin || false;
        if(!sameReaderLayer && (!initial || entry || Object.keys(route).length)) adapter.restore(route,entry?.snapshot || null);
        if(entry?.comparison && route.read) comparison?.show(entry.comparison);
        else comparison?.hide();
        write("replaceState",adapter.current());
      } finally {applying=false;}
      if(!route.read)finishClosing();
    }
    host.addEventListener("popstate",()=>apply());
    host.addEventListener("hashchange",()=>{if(host.location.hash!==handledHash)apply();});
    host.addEventListener("pagehide",remember);
    return {start:()=>apply(true),share(){remember();return sharedPosition(host.location.href,adapter.current(),adapter.snapshot());},remember,sceneChanged,openReader,readerClosed,openComparison,closeComparison,afterReaderClose(fn){afterClosing=fn;}};
  }
  return {layout,parse,serialize,stopFromSave,placementFromSave,paperFocus,passageAnchor,sharedPosition,installShare,historyController};
})();
