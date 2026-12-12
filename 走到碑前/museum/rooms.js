/* The galleries, mounts and circulation share a floor plan in metres. */
(() => {
  "use strict";
  const STONE = [.51, .48, .41], BRASS = [.62, .48, .28], BRONZE = [.29, .25, .20];
  const DARK = [.19, .18, .16], PAPER = [1, .99, .97], WHITE = [1, 1, 1];
  const dateWing = "wing-dates", scriptWing = "wing-scripts", artistWing = "wing-artists";
  const wingNames = {[dateWing]:"年代廊", [scriptWing]:"书体廊", [artistWing]:"书家廊"};
  const uv = [0,1,1,1,1,0,0,1,1,0,0,0];
  const pigments = {
    bronze:["#65513e","#292925","#ab855a"], ink:["#484e50","#202829","#91a299"],
    celadon:["#52625c","#293431","#a7ad91"], slate:["#535358","#27282d","#aaa193"],
    umber:["#615346","#302922","#ac9276"], red:["#654a40","#322824","#ba9273"]
  };
  const preset = {
    timeline:["bronze",4.4], tang:["bronze",5.6], song:["celadon",3.25], clerical:["ink",4.15],
    "yan-solo":["red",4.9], hall:["umber",5.3],
    "qin-han":["bronze",4.7],"wei-sui":["slate",4.1],yuan:["celadon",3.65],ming:["umber",5.25],qing:["red",4.75],
    "five-scripts":["umber",4.2],seal:["ink",3.95],regular:["slate",4.35],running:["celadon",3.55],
    cursive:["umber",3.9],"zhao-solo":["ink",3.45],"huang-solo":["slate",3.75],
    "wang-lineage":["bronze",3.8],"song-masters":["celadon",3.4],"ou-yan-liu":["ink",3.26]
  };
  const creates = {};
  const prepared = new Set();
  function surface(key, generator) {
    if (!prepared.has(key)) {
      prepared.add(key);
      creates[key] = generator;
      if (window.MuseumAssets) window.MuseumAssets.registerSurface(key, generator);
    }
    return key;
  }
  function canvas(width, height, painter) {
    const c = document.createElement("canvas");
    c.width = width; c.height = height;
    painter(c.getContext("2d"), width, height);
    return c;
  }
  function random(seed) {
    return () => {seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296;};
  }
  function finishMaterial(name) {
    return surface("room-finish-" + name, () => canvas(512, 512, (ctx,w,h) => {
      const p = pigments[name];
      const base = ctx.createLinearGradient(0,0,0,h);
      base.addColorStop(0,p[1]); base.addColorStop(.32,p[0]); base.addColorStop(.72,p[0]); base.addColorStop(1,p[1]);
      ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
      const pool=ctx.createRadialGradient(w*.52,h*.31,w*.025,w*.52,h*.31,w*.48);
      pool.addColorStop(0,"rgba(250,229,185,.19)");pool.addColorStop(1,"rgba(250,229,185,0)");
      ctx.fillStyle=pool;ctx.fillRect(0,0,w,h);
      const rng=random(2198);
      for(let i=0;i<11000;i++){
        ctx.fillStyle=rng()>.5?"rgba(248,241,214,.047)":"rgba(17,14,11,.065)";
        ctx.fillRect(rng()*w,rng()*h,1+rng()*2,.65+rng());
      }
    }));
  }
  function floorMaterial(hall) {
    return surface(hall?"room-travertine":"room-paving", () => canvas(512,512,(ctx,w,h)=>{
      const rng=random(544);
      for(let z=0;z<4;z++) for(let x=0;x<4;x++){
        const v=(hall?85:57)+Math.round(rng()*8);
        ctx.fillStyle='rgb('+[v+8,v+4,v-3]+')';
        ctx.fillRect(x*128,z*128,128,128);
        ctx.fillStyle="rgba(15,14,11,.28)";ctx.fillRect(x*128,z*128,1.5,128);ctx.fillRect(x*128,z*128,128,1.5);
        ctx.fillStyle="rgba(210,204,184,.11)";ctx.fillRect(x*128+1.5,z*128,1,128);
      }
      for(let i=0;i<16000;i++) {
        ctx.fillStyle=rng()>.55?"rgba(219,206,172,.075)":"rgba(19,17,14,.10)";
        ctx.fillRect(rng()*w,rng()*h,.5+rng()*3,.5+rng());
      }
    }));
  }
  function lettering(key,title,subtitle="",variant="door") {
    return surface("room-sign-"+key,()=>canvas(variant==="title"?1024:512,variant==="title"?256:128,(c,w,h)=>{
      const label=variant==="label", titleWall=variant==="title";
      c.fillStyle=label?"#d8cfba":titleWall?"#42392d":"#282a27";c.fillRect(0,0,w,h);
      const inset=titleWall?35:14;
      c.fillStyle=label?"#806b47":"#b29361";c.fillRect(inset,Math.round(h*.17),label?3:4,Math.round(h*.64));
      c.textBaseline="middle";c.fillStyle=label?"#26251f":"#f1e5c9";
      let size=label?46:titleWall?134:63;
      const font=n=>(label?"500 ":"500 ")+n+'px "Songti SC","Noto Serif CJK SC","SimSun",serif';
      c.font=font(size);
      while(size>17 && c.measureText(title).width>w-inset*3) c.font=font(--size);
      if(titleWall)c.textAlign="center";
      c.fillText(title,titleWall?w/2:inset*1.8,subtitle?h*.385:h*.51);
      if(subtitle) {
        let small=titleWall?38:24;
        c.font=small+'px "PingFang SC",sans-serif';
        while(small>12 && c.measureText(subtitle).width>w-inset*3)c.font=--small+'px "PingFang SC",sans-serif';
        c.fillStyle=label?"#534d3f":"#cbbda0";c.fillText(subtitle,titleWall?w/2:inset*1.8,h*.79);
      }
    }));
  }

  const asBox = (left,right,back,front) => ({left,right,back,front});
  const cx = b => (b.left+b.right)/2, cz = b => (b.back+b.front)/2;
  const contains=(b,x,z)=>x>=b.left&&x<=b.right&&z>=b.back&&z<=b.front;
  function painter(target) {
    const q=(a,b,c,d,tint,image,opacity=1,extra) => {
      const face={vertices:[...a,...b,...c,...a,...c,...d],center:a.map((n,i)=>(n+c[i])/2),tint,image,opacity,...extra};
      target.push(face);return face;
    };
    const flat=(x,y,z,w,d,t,img,alpha=1,extra)=>q([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],t,img,alpha,extra);
    function panel(x,y,z,w,h,normal,t,img,alpha=1,extra) {
      const [nx,nz]=normal;
      const rx=nz*w/2,rz=-nx*w/2;
      return q([x-rx,y,z-rz],[x+rx,y,z+rz],[x+rx,y+h,z+rz],[x-rx,y+h,z-rz],t,img,alpha,extra);
    }
    function box(x,y,z,w,h,d,t,img) {
      panel(x,y,z+d/2,w,h,[0,1],t,img);
      panel(x,y,z-d/2,w,h,[0,-1],t.map(v=>v*.84),img);
      panel(x-w/2,y,z,d,h,[-1,0],t.map(v=>v*.72),img);
      panel(x+w/2,y,z,d,h,[1,0],t.map(v=>v*.90),img);
      flat(x,y+h,z,w,d,t,img);
    }
    return {q,flat,panel,box};
  }
  function silkMaterial(warm=false) {
    const key=warm?"mount-silk-wheat":"mount-silk-celadon";
    return surface(key,()=>canvas(256,256,c=>{
      c.fillStyle=warm?"#cfb98e":"#9ca493";c.fillRect(0,0,256,256);
      for(let i=0;i<256;i+=3){
        c.fillStyle="rgba(255,249,224,.10)";c.fillRect(0,i,256,1);
        c.fillStyle="rgba(62,53,40,.085)";c.fillRect(i,0,1,256);
      }
      c.strokeStyle="rgba(255,248,215,.15)";c.lineWidth=1.25;
      for(let j=-1;j<5;j++)for(let i=-1;i<5;i++){
        const x=i*64+(j%2)*32,y=j*64;
        c.beginPath();c.moveTo(x,y+20);c.bezierCurveTo(x+12,y+16,x+12,y+3,x+18,y);
        c.bezierCurveTo(x+25,y+4,x+25,y+15,x+36,y+20);
        c.bezierCurveTo(x+23,y+22,x+22,y+34,x+18,y+39);
        c.bezierCurveTo(x+12,y+32,x+11,y+22,x,y+20);c.stroke();
      }
    }));
  }
  // Profiles project from their wall: a side view reveals the depth of the hardwood
  // and the inset mount. All margins and rods lie outside the measured picture.
  function mountPicture(p,x,bottom,z,width,height,normal,hanging=false) {
    const [nx,nz]=normal;
    const panel=(u,y,d,w,h,t,img)=>p.panel(x+nz*u+nx*d,y,z-nx*u+nz*d,w,h,normal,t,img);
    const matX=hanging?.12:.10,head=hanging?.24:.10,foot=hanging?.14:.105;
    const outer=width+2*matX,lo=bottom-foot,hi=bottom+height+head;
    const prism=(u,low,wide,tall,depth,tone)=>{
      panel(u,low,depth,wide,tall,tone);
      const corners=(h,d)=>[-1,1].map(s=>[x+nz*(u+s*wide/2)+nx*d,h,z-nx*(u+s*wide/2)+nz*d]);
      const a=corners(low,depth),b=corners(low+tall,depth),c=corners(low,-.035),e=corners(low+tall,-.035);
      p.q(a[0],b[0],e[0],c[0],tone.map(v=>v*.70));p.q(a[1],c[1],e[1],b[1],tone.map(v=>v*.76));
      p.q(b[0],b[1],e[1],e[0],tone.map(v=>Math.min(1,v*1.12)));
    };
    panel(.017,lo-.024,-.025,outer+.085,hi-lo+.05,[.20,.185,.153]);
    if(hanging) {
      panel(0,lo,.003,outer,hi-lo,WHITE,silkMaterial());
      for(const y of [bottom-.015,bottom+height+.002])panel(0,y,.008,width+.037,.015,[.70,.52,.29]);
      for(const y of [lo-.024,hi-.008]) {
        prism(0,y,outer+.10,.036,.022,[.26,.185,.115]);
        for(const side of [-1,1])prism(side*(outer/2+.046),y-.004,.065,.044,.028,[.42,.305,.179]);
      }
    } else {
      prism(0,lo-.046,outer+.092,hi-lo+.092,.016,[.26,.191,.132]);
      // Contrasting raised fillet and inner recess are visible at oblique angles.
      panel(0,lo-.029,.022,outer+.058,hi-lo+.058,[.54,.416,.251]);
      panel(0,lo-.018,.025,outer+.036,hi-lo+.036,[.22,.168,.119]);
      panel(0,lo,.028,outer,hi-lo,[.94,.89,.75],silkMaterial(true));
      panel(0,bottom-.013,.031,width+.026,height+.026,[.78,.71,.56]);
    }
    return hanging?.014:.035;
  }

  function mergeArchitecture(faces) {
    const batches=new Map(),result=[];
    for(const f of faces) {
      if(f.opacity!==1 || f.handscroll!==undefined || f.relief || (f.image && !/^(room-finish|room-paving|room-travertine|mount-silk|museumOak|museumLimestone)/.test(f.image))) {
        result.push(f);continue;
      }
      const key=(f.image||"")+"|"+f.tint.join(",");
      let batch=batches.get(key);
      if(!batch) {
        batch={...f,vertices:[],uvs:[]};
        batches.set(key,batch);result.push(batch);
      }
      const uvs=f.uvs||uv;
      for(const n of f.vertices)batch.vertices.push(n);
      for(const n of uvs)batch.uvs.push(n);
    }
    return result;
  }

  function build(catalog,exhibits,helpers={}) {
    const works=new Map(exhibits.map(w=>[w.id,w]));
    const rooms={},placements=[],stations={},portals=[],buckets=new Map(),scenes=new Map();
    function room(id,title,bounds,height=4.0,finish="umber") {
      return rooms[id]={id,title,bounds,ceiling:height,finish,obstacles:[],doors:[],placements:[]};
    }
    const hall=room("hall","总大厅",asBox(-2.675,11.725,-17.55,-7.15),4.25,"umber");
    const start={x:4.525,y:1.65,z:-14.55,yaw:Math.PI,pitch:.005};
    const point=(x,z,tx,ty,tz)=>({x,z,lookAt:[tx,ty,tz]});
    hall.entry=point(start.x,start.z,4.525,1.76,hall.bounds.front);

    function portal(a,b,x,z,axis,width=2.4) {
      const door={a:a.id,b:b.id,x,z,axis,width};
      portals.push(door);a.doors.push(door);b.doors.push(door);return door;
    }
    const additionalScrolls=new Set(["dan-ba","songfeng","huang-tingjian-zhushangzuo"]);
    function openedScroll(work) {
      const edition=window.MuseumScrollEditions?.[work.id];
      if(!edition)return null;
      const rolls=edition.rolls.map((roll,i)=>{
        const scale=MuseumScrollScale.get(work.id,i);
        return {image:"roll-"+work.id+"-"+(i+1),aspect:roll.width/roll.height,
          length:scale.width,paperDepth:scale.height,scale,title:roll.title};
      });
      const interval=.38, length=rolls.reduce((sum,roll)=>sum+roll.length,0)+interval*(rolls.length-1);
      const paperDepth=Math.max(...rolls.map(roll=>roll.paperDepth));
      // In Chinese reading order, the first physical scroll is at the right end.
      let right=length/2;
      for(const roll of rolls){
        roll.offset=right-roll.length/2;
        right-=roll.length+interval;
      }
      return {kind:"scroll",rolls,length,paperDepth,width:length+.34,height:1.02,
        depth:Math.max(.61,paperDepth+.27),image:rolls[0].image};
    }
    function display(work) {
      if(work.id==="shimen")return {kind:"rock",width:4.62,height:2.61,depth:.82,image:"cliff"};
      if(work.id==="yan")return {kind:"stele",width:1.48,height:2.68,depth:.84,image:"steleA"};
      const a=work.archive;
      const opened=openedScroll(work);
      if(opened)return opened;
      if(work.scroll||additionalScrolls.has(work.id)) {
        const len=work.scroll?.length||a.size[0],depth=work.scroll?.depth||a.size[1];
        return {kind:"scroll",width:len+.76,height:1.18,depth:1.02,length:len,paperDepth:depth,image:work.scroll?.image||a.shots[0].key};
      }
      if(work.panels) {
        const width=work.panels.reduce((n,p)=>n+p.width,0)+.12*(work.panels.length-1);
        return {kind:"wall",width,height:Math.max(...work.panels.map(p=>p.height)),depth:.26,panels:work.panels};
      }
      const size=a?.size,shot=a?.shots?.[0];
      if(!shot)throw Error("无可陈列影像："+work.id);
      if(!size)return {kind:"screen",width:1.68,height:1.08,depth:.19,image:shot.key,aspect:shot.aspect};
      if(size[1]<.80&&size[0]<.98) return {kind:"leaf",width:Math.max(.84,size[0]+.34),paperWidth:size[0],height:size[1],depth:.86,image:shot.key,aspect:shot.aspect};
      return {kind:"wall",width:size[0],height:size[1],depth:.26,image:shot.key,aspect:shot.aspect};
    }
    const companions={
      timeline:["mao-gong-ding","li-li-qi","li-cao-quan","zhengzuo","meng-ying-shi-ba-ti","dong-qichang-caoshi","li-zheng-fu","he-shaoji-couplet"],
      "qin-han":["li-shi-chen","li-li-qi","li-heng-fang","li-yi-ying","li-kong-zhou","li-xi-xia"],
      "wei-sui":["le-yi","zhang-zhi-guanjuntie","wang-xizhi-yuanhuantie","kuaixue","luoshen-13","wang-xizhi-shiqitie"],
      tang:["duo-bao","zhengzuo","hua-du","huang-fu","dao-yin","kong-miao","shen-ce"],
      song:["hanshan-pang","huang-tingjian-libai-shi","su-qianchibi","mengzhao",["shusu",1],["wuju-letter",1]],
      yuan:[["dan-ba",1],["miao-yan",1],["xianyu-qi-jue",1],["zhao-mengfu-qianziwen",1]],
      ming:["dong-qichang-caoshi","tu-long-shanjushi","wang-duo-caozhongtang",["wangduo-qingliang",1],["qing-jing",1],["zui-weng",1]],
      qing:["li-he-shao-ji","he-shaoji-couplet","liu-yong-xingshu","wang-shu-lin-shiqitie","li-jin-nong","li-yi-bing-shou"],
      "five-scripts":["li-cao-quan","zhang","zhengzuo","wang-duo-caozhongtang","wu-chang-shuo-lin-shi-gu","li-yi-ying"],
      seal:["lang-ya-tai","tai-shan-ke-shi","zhao-zhi-qian-five","wu-rang-zhi-nan-shan","tian-fa-shen-chen",["shi-gu-wen",2]],
      clerical:["cuan","li-heng-fang","li-zheng-fu","li-gui-fu","li-he-shao-ji","li-hua-shan"],
      regular:["cuan","duo-bao","huang-fu","hua-du","shen-ce","yan-ta"],
      running:["zhengzuo","kuaixue","wuju-letter","jiuhua","pingan-heru-fengju","dong-songmasters"],
      cursive:["dong-qichang-caoshi","tu-long-shanjushi","xu-wei-qiuxing","suojing-yueyitie","huangxiang-jijiuzhang","wang-xizhi-shiqitie"],
      "yan-solo":[["yan-miao",1],["jizhi",1],["zhengzuo",1],["jizhi",2]],
      "zhao-solo":[["miao-yan",1],["dan-ba",1],["zhao-mengfu-qianziwen",1],["dan-ba",2]],
      "huang-solo":["hanshi",["huang-tingjian-zhushangzuo",1],["songfeng",1]],
      "wang-lineage":["le-yi","luoshen-13",["wang-xizhi-shiqitie",1],["wang-xizhi-shiqitie",2],["lanting-shenlong",1],["kuaixue",1]],
      "song-masters":["wuju-letter","tumu","hanshan-pang","huang-tingjian-libai-shi",["shusu",1],["songfeng",1]],
      "ou-yan-liu":["zhengzuo","duo-bao","mengzhao",["jiu-cheng",1],["yan-miao",1],["xuan-mi",1]]
    };
    function measureStation(stop) {
      const pieces=stop.works.map(id=>{
        const work=works.get(id);
        if(!work)throw Error("展站引用未知作品："+id);
        return {work,display:display(work)};
      });
      return {stop,pieces,width:Math.max(2.35,pieces.reduce((sum,p)=>sum+Math.max(.88,p.display.width)+.57,0)+.52)};
    }
    // The curator chooses an anchor and a viewing direction for each stop. Fit the
    // actual cases around those anchors before fitting the walls around the show.
    function arrangePieces(group) {
      const displays=group.pieces.map(p=>p.display);
      group.hasScroll=displays.some(d=>d.kind==="scroll");
      if(displays.length===2 && displays.every(d=>d.rolls)) {
        // A shared aisle between two offset desks leaves both entire rolls walkable.
        const stagger=Math.min(1.05,Math.min(...displays.map(d=>d.width))*.20);
        const separation=2.15+(displays[0].depth+displays[1].depth)/2;
        group.paired=true;
        group.offsets=[[-stagger,-separation/2],[stagger,separation/2]];
      } else {
        const pitches=displays.map(d=>Math.max(.88,d.width));
        let edge=-(pitches.reduce((a,b)=>a+b,0)+.57*(pitches.length-1))/2;
        group.offsets=pitches.map(pitch=>{
          const x=edge+pitch/2;edge+=pitch+.57;return [x,0];
        });
      }
      if(group.hasScroll)group.angle=0; // Scale calibration and close reading use world X.
      const cs=Math.abs(Math.cos(group.angle||0)),sn=Math.abs(Math.sin(group.angle||0));
      let halfX=0,halfZ=0;
      displays.forEach((d,i)=>{
        const [x,z]=group.offsets[i];
        const width=d.width+(d.kind==="wall"?.51:d.kind==="screen"?.17:.11);
        halfX=Math.max(halfX,cs*(Math.abs(x)+width/2)+sn*(Math.abs(z)+d.depth/2));
        halfZ=Math.max(halfZ,sn*(Math.abs(x)+width/2)+cs*(Math.abs(z)+d.depth/2));
      });
      group.halfX=halfX;group.halfZ=halfZ;
    }
    function nearbyAnchor(group,occupied) {
      const gap=1.48, {x,z,halfX,halfZ}=group;
      // The nearest feasible point is either the anchor, the edge of one
      // expanded obstacle, or an intersection of two such edges.
      const xs=[x],zs=[z];
      for(const b of occupied) {
        xs.push(b.left-gap-halfX,b.right+gap+halfX);
        zs.push(b.back-gap-halfZ,b.front+gap+halfZ);
      }
      let best=null,cost=Infinity;
      for(const xx of xs)for(const zz of zs) {
        const distance=(xx-x)**2+(zz-z)**2;
        if(distance>=cost)continue;
        if(occupied.some(b=>xx+halfX>b.left-gap+.001 && xx-halfX<b.right+gap-.001 &&
          zz+halfZ>b.back-gap+.001 && zz-halfZ<b.front+gap-.001))continue;
        best=[xx,zz];cost=distance;
      }
      [group.x,group.z]=best;
      return asBox(group.x-halfX,group.x+halfX,group.z-halfZ,group.z+halfZ);
    }
    function blueprint(show) {
      const stops=show.stops.map(measureStation);
      const steleFront=show.id==="tang" && stops.find(s=>s.stop.id==="stele-front");
      const reverse=show.id==="tang" && stops.find(s=>s.stop.id==="stele-back");
      if(steleFront && reverse && steleFront.pieces[0].work.id===reverse.pieces[0].work.id)
        reverse.repeat=steleFront;
      const main=stops.filter(s=>!s.stop.optional),side=stops.filter(s=>s.stop.optional);
      const template=galleryLayout(show.id);
      const occupied=[],bounds=[],extras=[];
      const assigned=new Set(stops.flatMap(s=>s.pieces.map(p=>p.work.id)));
      for(const entry of companions[show.id]||[]) {
        const id=Array.isArray(entry)?entry[0]:entry;
        if(assigned.has(id)||!window.MuseumScrollEditions?.[id])continue;
        const work=works.get(id),d=display(work);
        extras.push({work,display:d,pieces:[{work,display:d}]});assigned.add(id);
      }
      main.forEach((s,i)=>{
        const [x,z,normal,angle=0]=template?.anchors?.[s.stop.id] || template?.spots?.[i] || [0,0,1];
        Object.assign(s,{x:x*.83,z:z*.83,normal,angle});
        if(show.group==="书家" && i===0 && !angle)s.angle=.55;
      });
      // The chronology makes one outward and one return run. Seal script follows
      // the same inscription wall throughout, including its full two-scroll desk.
      if(show.id==="timeline" || show.id==="seal") {
        const split=show.id==="timeline"?Math.ceil(main.length/2):main.length;
        for(const [i,row] of [main.slice(0,split),main.slice(split)].entries()) {
          const span=row.reduce((sum,s)=>sum+s.width+1.2,0)-1.2;
          let edge=-span/2;
          for(const s of row) {
            s.x=(i?-1:1)*(edge+s.width/2);edge+=s.width+1.2;
            s.z=show.id==="seal"?-1.15:i?3.45:-3.45;s.normal=i?-1:1;
          }
        }
      }
      // Short optional works have their own bay; physical companion scrolls
      // keep a full table and aisle instead of becoming wall-screen excerpts.
      side.forEach((s,i)=>Object.assign(s,{x:(i%2?1:-1)*3.1,z:5.55+Math.floor(i/2)*2.1,normal:-1,angle:0}));
      extras.forEach((s,i)=>Object.assign(s,{x:(i%2?1:-1)*3.15,z:(i<2?-5.35:5.35),normal:1,angle:0}));
      const groups=[...main.filter(s=>!s.repeat),...side,...extras];
      for(const group of groups) {
        arrangePieces(group);
        const rect=nearbyAnchor(group,occupied);
        occupied.push(rect);bounds.push(rect);
        if(group===steleFront) {
          // Keep the axial approach free, with a separate passage to the reverse.
          occupied.push(asBox(group.x-1.30,group.x+1.30,group.z-10,group.z+1.6));
          bounds.push(asBox(group.x-2.5,group.x+2.5,group.z-4.8,group.z+2.1));
        }
      }
      const left=Math.min(...bounds.map(b=>b.left)),right=Math.max(...bounds.map(b=>b.right));
      const back=Math.min(...bounds.map(b=>b.back)),front=Math.max(...bounds.map(b=>b.front));
      const centerX=(left+right)/2,centerZ=(front+back)/2;
      for(const g of groups){g.x-=centerX;g.z-=centerZ;}
      const width=Math.max(8.5,right-left+3.4),depth=Math.max(8.2,front-back+3.9);
      return {width,depth,stops,firstDisplay:stops[0].repeat || stops[0],companionScrolls:extras,dividerZ:-centerZ};
    }
    function galleryLayout(id) {
      const settings={
        tang:{anchors:{"stele-front":[0,-2.2,1],"stele-back":[0,-2.2,1],"jiu-cheng":[4.4,-.4,1],"jizhi":[-3.2,3.4,-1]}},
        song:{spots:[[-4.0,-4.25,1],[-3.35,2.6,1],[3.1,-.9,1],[4.6,4.65,-1]]},
        clerical:{spots:[[-5.3,2.1,1],[-2.25,-2.1,1],[3.75,-2.1,1],[3.35,3.95,-1]]},
        "yan-solo":{spots:[[-4.1,1.45,1],[.15,-2,1],[3.65,.75,1],[-.2,3.9,-1]]},
        "five-scripts":{spots:[[-4.65,1.35,1,.95],[-3.12,-3.26,1,.67],[2.65,-3.3,1,-.48],[4.62,.71,-1],[-.2,4,-1]]},
        "qin-han":{spots:[[-4.9,2.35,-1],[-4.2,-2,1],[2,-3.45,1],[3.65,3.6,-1]]},
        "wei-sui":{spots:[[-4.75,2.8,-1],[-4.9,-1.6,1],[.1,-3,1],[4.85,-.65,1,-.35],[3.25,3.95,-1]]},
        "yuan":{spots:[[-.9,2.3,-1],[-2.65,-2,1],[2,-2.0,1]]},
        "ming":{spots:[[-4.7,2.8,-1],[-4.7,-2.25,1],[.95,-2.65,1],[4.85,2.4,-1,.5]]},
        "qing":{spots:[[-4.95,3.7,-1,-.9],[-4.95,-1.2,1,1.1],[1.5,-3.45,1],[5.5,2.5,-1,.8]]},
        "regular":{spots:[[-5.2,2.5,-1],[-3,-3.05,1],[2.7,-2,1,-.27],[4.0,3.6,-1]]},
        "running":{spots:[[-5.5,3.1,-1],[-4.8,-2.1,1],[1.8,-2.35,1],[3.7,3.1,-1]]},
        "cursive":{spots:[[-4.2,2.4,-1],[-4,-1.7,1],[2.25,-2.95,1],[2.85,3.95,-1]]},
        "zhao-solo":{spots:[[-.9,.35,1],[4.5,-1.8,1,-.74],[4.6,3.15,-1,.68]]},
        "huang-solo":{spots:[[-1,-2.15,1],[-1.65,1.85,1],[4.9,2.2,-1,.65]]},
        "wang-lineage":{spots:[[-3.3,2.35,-1],[-3.4,-2.35,1],[3.15,-2.35,1],[4,2.35,-1]]},
        "song-masters":{spots:[[-3.7,1.2,1],[.7,-2.6,1],[3.5,2.8,-1,.55]]},
        "ou-yan-liu":{spots:[[-2.05,-.10,1,.62],[.28,-.73,1,0],[2.16,-.16,1,-.59]]}
      };
      return settings[id];
    }
    const plans=new Map(catalog.shows.map(s=>[s.id,blueprint(s)]));
    const groups=[
      {id:dateWing,shows:catalog.shows.filter(s=>s.group==="年代"),axis:"x",sign:-1,edge:hall.bounds.left,first:hall.bounds.left-1.05,mid:-12.35},
      {id:scriptWing,shows:catalog.shows.filter(s=>s.group==="书体"),axis:"x",sign:1,edge:hall.bounds.right,first:hall.bounds.right+1.05,mid:-12.35},
      {id:artistWing,shows:catalog.shows.filter(s=>s.group==="书家"),axis:"z",sign:-1,edge:hall.bounds.back,first:-30.9,mid:4.525}
    ];
    const aisle=1.50;
    for(const wing of groups) {
      if(wing.id===artistWing) {
        const northern=Object.values(rooms).filter(r=>r.show && r.bounds.front<-12);
        wing.first=Math.min(-30.9,...northern.map(r=>r.bounds.back-2.9));
      }
      const edges=[wing.first,wing.first];
      const cells=[];
      for(let i=0;i<wing.shows.length;i+=2) {
        const pair=wing.shows.slice(i,i+2);
        for(const [side,show] of pair.entries()) {
          const plan=plans.get(show.id),edge=edges[side];
          const end=edge+wing.sign*(wing.axis==="x"?plan.width:plan.depth);
          edges[side]=end;
          const a=Math.min(edge,end),b=Math.max(edge,end);
          const sign=side?-1:1;
          const near=wing.mid+sign*aisle;
          const far=near+sign*(wing.axis==="x"?plan.depth:plan.width);
          const bounds=wing.axis==="x"?asBox(a,b,Math.min(near,far),Math.max(near,far)):asBox(Math.min(near,far),Math.max(near,far),a,b);
          const pal=preset[show.id]||[Object.keys(pigments)[(i+side+(wing.axis==="z"?2:0))%6],4.25];
          const r=room(show.id,show.title,bounds,pal[1],pal[0]);
          r.wingId=wing.id;r.plan=plan;r.show=show;
          cells.push({r,side,near,edge,end});
        }
      }
      const edge=wing.sign<0?Math.min(...edges):Math.max(...edges);
      const bounds=wing.axis==="x"?asBox(Math.min(edge,wing.edge),Math.max(edge,wing.edge),wing.mid-aisle,wing.mid+aisle):
        asBox(wing.mid-aisle,wing.mid+aisle,Math.min(edge,wing.edge),Math.max(edge,wing.edge));
      const corridor=room(wing.id,wingNames[wing.id],bounds,3.48,wing.axis==="z"?"celadon":"umber");
      corridor.wing=true;
      const cross=(long,wide)=>wing.axis==="x"?[long,wide]:[wide,long];
      const [hx,hz]=cross(wing.edge,wing.mid);
      portal(hall,corridor,hx,hz,wing.axis,3.15);
      const [ix,iz]=cross(wing.edge+wing.sign*1.23,wing.mid);
      const [tx,tz]=cross(wing.edge+wing.sign*7,wing.mid);
      corridor.entry=point(ix,iz,tx,1.58,tz);corridor.exit=hall.entry;
      const bySide=[[],[]];
      for(const cell of cells) {
        const {r,side,near,edge:from,end:to}=cell,sign=side?-1:1;
        const span=Math.abs(to-from);
        const mid=(from+to)/2,first=r.plan.firstDisplay;
        const groupWidth=first.pieces.reduce((v,p)=>v+Math.max(.88,p.display.width)+.57,0)-.57;
        const leadOffset=(Math.max(.88,first.pieces[0].display.width)-groupWidth)/2;
        const desired=wing.axis==="x"?mid+first.x+leadOffset+(r.id==="timeline"?2.15:.47):mid+first.z+2.15;
        const entrance=Math.max(Math.min(from,to)+1.82,Math.min(Math.max(from,to)-1.82,desired));
        const [px,pz]=cross(entrance,near);
        const ax=wing.axis==="x"?"z":"x";
        portal(corridor,r,px,pz,ax,2.55);
        const [ex,ez]=cross(entrance,near+sign*.63);
        const [vx,vz]=cross(entrance,near+sign*4);
        r.entry=point(ex,ez,vx,1.5,vz);
        const opposite=Math.abs(entrance-from)>Math.abs(to-entrance)?from+(to-from)*.15:from+(to-from)*.85;
        const out=span>=13&&Math.abs(opposite-entrance)>3.15?opposite:entrance;
        const [ox,oz]=cross(out,near);
        if(out!==entrance)portal(corridor,r,ox,oz,ax,1.9);
        const [outX,outZ]=cross(out,near-sign*.8);
        r.exit=point(outX,outZ,hx,1.5,hz);
        const previous=bySide[side].at(-1);
        if(previous) {
          const crossing=near+sign*1.55;
          const [x,z]=cross(from,crossing);
          portal(previous,r,x,z,wing.axis,1.7);
        }
        bySide[side].push(r);
      }
    }
    // The transverse cloister occupies the open strip between the north walls
    // of the period/script wings and the near ends of the artist galleries.
    // Its two halves meet through the existing artist concourse; no stacked floors.
    for(const west of [true,false]) {
      const candidates=Object.values(rooms).filter(r=>r.show&&r.wingId===(west?dateWing:scriptWing)&&r.bounds.front<-12);
      const inner=rooms[artistWing].bounds,edge=west?inner.left:inner.right;
      const outer=west?Math.min(...candidates.map(r=>r.bounds.left)):Math.max(...candidates.map(r=>r.bounds.right));
      const near=Math.min(...candidates.map(r=>r.bounds.back)),far=groups[2].first;
      const passage=room(west?"link-dates-artists":"link-scripts-artists",west?"年代与书家联廊":"书体与书家联廊",
        asBox(Math.min(edge,outer),Math.max(edge,outer),far,near),3.45,west?"bronze":"ink");
      passage.wing=true;passage.link=true;
      portal(passage,rooms[artistWing],edge,(near+far)/2,"x",2.65);
      const toward=west?-1:1;
      passage.entry=point(edge+toward*.8,(near+far)/2,edge+toward*4,1.65,(near+far)/2);
      passage.exit=rooms[artistWing].entry;
      for(const r of candidates.filter(r=>Math.abs(r.bounds.back-near)<.04)) {
        const x=r.bounds.left+(r.bounds.right-r.bounds.left)*.62;
        portal(passage,r,x,near,"z",2.15);
      }
      const artistRoom=rooms[west?"zhao-solo":"yan-solo"];
      portal(passage,artistRoom,cx(artistRoom.bounds),far,"z",2.25);
    }
    function block(r,x,z,w,d) {
      r.obstacles.push(asBox(x-w/2-.18,x+w/2+.18,z-d/2-.18,z+d/2+.18));
    }
    for(const dx of [-2.42,2.42])block(hall,4.525+dx,-11.25,1.60,.42);
    function blocked(r,x,z) { return r.obstacles.some(b=>contains(b,x,z)); }
    function safeStand(r,pose,radii=[1.15,1.55,2,2.65,3.3,4]) {
      if (!blocked(r,pose.x,pose.z)&&contains(r.bounds,pose.x,pose.z))return pose;
      const [tx,,tz]=pose.lookAt;
      const preferred=Math.atan2(pose.z-tz,pose.x-tx);
      for(const radius of radii)for(const offset of [0,.24,-.24,.4,-.4,.85,-.85,1.4,-1.4,2,-2,Math.PI]){
        const x=tx+Math.cos(preferred+offset)*radius,z=tz+Math.sin(preferred+offset)*radius;
        const b=r.bounds;
        if(x>b.left+.45&&x<b.right-.45&&z>b.back+.45&&z<b.front-.45&&!blocked(r,x,z))return {...pose,x,z};
      }
      return pose;
    }
    // Additional works on the perimeter. Numbered views are separate catalogue
    // photographs, and are shown on a labelled digital display at their own ratio.
    function wallDisplay(work,shotIndex,study) {
      const d=display(work),shot=work.archive?.shots[shotIndex||0];
      if(d.rolls)return d;
      if(study || d.kind==="scroll" || d.kind==="screen") {
        const image=shot?.key || d.image,info=window.MuseumAssetIndex?.[image];
        const aspect=shot?.aspect || (info?info.w/info.h:d.length/d.paperDepth);
        const isCompare=study||d.kind==="scroll";
        if(isCompare&&aspect>4) {
          const width=2.55,overview=width/aspect;
          // A long secondary photograph has its own panoramic rail. For very
          // long scrolls the full strip is accompanied by a readable excerpt.
          const excerpt=aspect>12?{from:shotIndex===2?.28:.63,span:4.7/aspect}:null;
          const height=overview+(excerpt?.span?width/(aspect*excerpt.span)+.035:0)+.05;
          return {kind:"screen",width,height,depth:.095,image,aspect,overview,excerpt};
        }
        return {kind:"screen",width:1.68,height:1.08,depth:.095,image,aspect};
      }
      if(d.kind==="leaf")return {...d,kind:"wall",width:d.paperWidth,depth:.095};
      return {...d,depth:.095};
    }
    function wallSlots(r) {
      const b=r.bounds,slots=[];
      for(const edge of ["back","front","left","right"]){
        const across=edge==="back"||edge==="front";
        const [nx,nz]={back:[0,1],front:[0,-1],left:[1,0],right:[-1,0]}[edge];
        const lo=across?b.left:b.back,hi=across?b.right:b.front;
        for(let pos=lo+.8;pos<hi-.65;pos+=.48) {
          const x=(across?pos:b[edge])+nx*.13,z=(across?b[edge]:pos)+nz*.13;
          slots.push({x,z,nx,nz,edge,pos,lo,hi});
        }
      }
      return slots;
    }
    function hangCompanions(r) {
      const assigned=new Set(r.placements.map(p=>p.workId)), slots=wallSlots(r),used=[];
      const first=r.placements[0],entry=r.entry,head=Math.atan2(first.lookAt[0]-entry.x,first.lookAt[2]-entry.z);
      for(const item of companions[r.id]||[]) {
        const [id,shotIndex]=Array.isArray(item)?item:[item,0],work=works.get(id);
        if(!work || (assigned.has(id)&&!shotIndex) || (shotIndex&&!work.archive?.shots[shotIndex]))continue;
        if(window.MuseumScrollEditions?.[id])continue;
        const d=wallDisplay(work,shotIndex,Boolean(shotIndex));
        if(d.kind==="rock"||d.kind==="stele"||d.height>r.ceiling-.52)continue;
        const width=d.width+.40;
        let best=null,score=-Infinity;
        for(const s of slots) {
          const {x,z,nx,nz,edge,pos,lo,hi}=s;
          if(pos-width/2<lo+.25 || pos+width/2>hi-.25)continue;
          if(r.doors.some(door=>entryEdge(r,door)===edge && Math.abs(pos-(nx?door.z:door.x))<(door.width+width)/2+.24))continue;
          if(used.some(s2=>s2.edge===edge && Math.abs(s2.pos-pos)<(s2.width+width)/2+.31))continue;
          if([.5,1.05,1.55].some(gap=>blocked(r,x+nx*gap,z+nz*gap)))continue;
          const dist=Math.hypot(x-entry.x,z-entry.z),cos=Math.cos(Math.atan2(x-entry.x,z-entry.z)-head);
          const facing=((entry.x-x)*nx+(entry.z-z)*nz)/Math.max(.01,dist);
          const spread=used.length?Math.min(...used.map(a=>Math.hypot(a.x-x,a.z-z))):4;
          const value=cos*4+Math.min(1,facing)*1.3-Math.abs(dist-4.2)*.28+Math.min(3.8,spread)*.7;
          if(value>score){score=value;best=s;}
        }
        if(!best)continue;
        const {x,z,nx,nz}=best,y=Math.max(1.50,d.height/2+.30);
        const lookAt=[x,y,z],stand=point(x+nx*Math.max(1.18,d.height*.83),z+nz*Math.max(1.18,d.height*.83),...lookAt);
        const nearest=stations[r.id].filter(s=>!s.optional).reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b);
        const isImage=d.kind==="screen",part=work.archive?.shots[shotIndex]?.caption;
        const studyLabel=isImage?(shotIndex?"馆藏分图 "+(shotIndex+1)+(part&&part!=="馆藏公布影像"?" · "+part:""):"馆藏对读影像")+" · 数字阅览，保持图像比例"+(d.excerpt?(shotIndex===2?" · 上栏全图，下栏左部选段":" · 上栏全图，下栏右部选段"):""):"对读展件 · 登记尺幅";
        const pl={id:r.id+".wall."+id+(shotIndex?"."+shotIndex:""),roomId:r.id,workId:id,stationIndex:nearest.index,
          supplemental:true,studyLabel,studyIndex:shotIndex,kind:d.kind,display:d,x,y,z,normal:1,angle:Math.atan2(nx,nz),lookAt,stand,
          labelPoint:[x+nx*.09,Math.max(.20,y-d.height/2-.22),z+nz*.09]};
        placements.push(pl);r.placements.push(pl);used.push({...best,width});assigned.add(id);
      }
    }
    function layScroll(pl,work) {
      const d=pl.display;
      pl.scroll={fixed:true,x:pl.x,z:pl.z,y:.983,length:d.length,depth:d.paperDepth,
        caseWidth:d.width,caseDepth:d.depth,image:d.image,imageFit:[d.length,d.paperDepth],rolls:d.rolls};
      // Start at the inscription when an opening silk margin is very long.
      const roll=d.rolls?.[0],scan=window.MuseumScrollEditions?.[work.id]?.rolls[0];
      const photographed=roll?.scale.imageWidth ?? roll?.length ?? d.length;
      const end=pl.x+d.length/2-(roll?.length ?? d.length)+(roll?.scale.imageOffset ?? 0)+photographed;
      const margin=scan?.startX!=null && roll ? (1-scan.startX/scan.width)*photographed : 0;
      const x=Math.max(pl.x-d.length/2, end-margin-Math.min(.22,d.length*.18));
      const along=Math.min(.90,photographed*.15);
      pl.lookAt=[Math.max(pl.x-d.length/2,x-along),.983,pl.z];
      pl.stand=point(x,pl.z+d.depth/2+.75,...pl.lookAt);
      pl.labelPoint=[x,.86,pl.z+d.depth/2];
    }
    for(const show of catalog.shows) {
      const r=rooms[show.id],b=r.bounds,plan=r.plan,stationList=[];
      stations[show.id]=stationList;
      const midX=cx(b),midZ=cz(b),sideDoor=r.wingId===artistWing;
      const towardDoorZ=Math.sign(r.entry.z-midZ);
      const mirror=sideDoor?1:towardDoorZ*(Math.sign(plan.firstDisplay.z)||1);
      const mirrorX=sideDoor?Math.sign(r.entry.x-midX)*(Math.sign(plan.firstDisplay.x)||1):1;
      for(const [i,s] of plan.stops.entries()) {
        if(s.repeat)continue;
        const unpack=[];
        const n=s.hasScroll?1:!sideDoor&&(s===plan.firstDisplay||(r.id==="seal"&&!s.stop.optional))?towardDoorZ:s.normal*mirror;
        const angle=(s.angle||0)*mirror*mirrorX;
        const rowCos=Math.cos(angle),rowSin=Math.sin(angle);
        for(const [pieceIndex,piece] of s.pieces.entries()) {
          const {work,display:d}=piece;
          const [offset,across]=s.offsets[pieceIndex];
          // A reflected museum wing still keeps the rolls' right-to-left orientation.
          const u=offset*mirrorX,v=across*mirror;
          const x=midX+s.x*mirrorX+rowCos*u+rowSin*v,z=midZ+s.z*mirror-rowSin*u+rowCos*v;
          const y=d.kind==="leaf"?1.04:d.kind==="scroll"?.983:d.kind==="stele"?1.66:d.kind==="rock"?1.60:
            Math.max(1.55,d.height/2+.36);
          const rockOffset=d.kind==="rock"?-1.03*n:0;
          const lookAt=[x+rockOffset,y,z];
          const viewDistance=d.kind==="scroll"?1.12:d.kind==="leaf"?1.05:d.kind==="stele"?4.4:d.kind==="rock"?2.65:Math.max(1.40,d.height*.92);
          const stand=point(x+rockOffset+n*rowSin*viewDistance,z+n*rowCos*viewDistance,...lookAt);
          const placement={id:show.id+"."+s.stop.id+"."+work.id,roomId:r.id,workId:work.id,stationIndex:i,
            x,y,z,normal:n,angle,lookAt,stand,kind:d.kind,display:d};
          if(d.kind==="scroll")layScroll(placement,work);
          const bodyWidth=d.width+(d.kind==="screen"?.17:d.kind==="wall"?.51:.11);
          block(r,x,z,Math.abs(rowCos)*bodyWidth+Math.abs(rowSin)*d.depth,Math.abs(rowCos)*d.depth+Math.abs(rowSin)*bodyWidth);
          placements.push(placement);r.placements.push(placement);unpack.push(placement);
        }
        const first=unpack[0];
        const groupDist=Math.max(1.55,Math.min(3.65,s.halfX*1.24));
        const stand=s.paired?point(midX+s.x*mirrorX,midZ+s.z*mirror,first.x,first.y,first.z):unpack.length>1?point(midX+s.x*mirrorX+rowSin*n*groupDist,midZ+s.z*mirror+rowCos*n*groupDist,midX+s.x*mirrorX,1.34,midZ+s.z*mirror):first.stand;
        stationList[i]={...s.stop,index:i,placements:unpack,...stand};
      }
      for(const [i,s] of plan.stops.entries())if(s.repeat) {
        const p=stationList[plan.stops.indexOf(s.repeat)].placements[0];
        const stand=point(p.x+.46,p.z-p.normal*1.85,p.x,1.75,p.z);
        stationList[i]={...s.stop,index:i,placements:[p],...stand};
      }
      for(const extra of plan.companionScrolls) {
        const {work,display:d}=extra,x=midX+extra.x*mirrorX,z=midZ+extra.z*mirror;
        const nearest=stationList.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<=Math.hypot(b.x-x,b.z-z)?a:b);
        const pl={id:r.id+".wall."+work.id,roomId:r.id,workId:work.id,stationIndex:nearest.index,
          supplemental:true,kind:"scroll",display:d,x,y:.983,z,normal:1,angle:0};
        layScroll(pl,work);block(r,x,z,d.width+.11,d.depth);
        placements.push(pl);r.placements.push(pl);
      }
      if(r.id==="timeline"){
        const w=b.right-b.left;
        r.dividerZ=midZ+plan.dividerZ*mirror;
        for(const offset of [-.34,0,.34]) block(r,midX+w*offset,r.dividerZ,Math.min(4.2,w*.15),.16);
      }
      if(r.id==="seal") {
        const mounts=stationList.filter(st=>!st.optional).flatMap(st=>st.placements);
        // Use the back of each vertical display as its own section of the
        // inscription wall; leave an open bay where the long desk runs.
        r.sealWalls=mounts.filter(pl=>pl.kind==="wall"||pl.kind==="screen").map(pl=>({
          x:pl.x,z:pl.z-pl.normal*.28,width:pl.display.width+.24,normal:pl.normal
        }));
        for(const wall of r.sealWalls)block(r,wall.x,wall.z,wall.width,.10);
      }
      hangCompanions(r);
      for(const p of r.placements) {
        p.stand=p.kind==="stele"?safeStand(r,p.stand,[4.40,4.05,3.75,3.45]):safeStand(r,p.stand);
        if(p.kind==="stele"){
          const nx=Math.sin(p.angle),nz=Math.cos(p.angle);
          const face=Math.sign((p.stand.x-p.x)*nx+(p.stand.z-p.z)*nz) || p.normal;
          p.stand.lookAt=[p.x+nx*face*.128,1.59,p.z+nz*face*.128];
        }
        if(p.kind==="rock") {
          const n=p.normal,cs=Math.cos(p.angle),sn=Math.sin(p.angle);
          const at=(u,y,depth)=>[p.x+cs*u+sn*depth,y,p.z-sn*u+cs*depth];
          p.stonePoint=(u,v)=>at(n*(-1.04+(u-.5)*2.05),.215+(1-v)*2.61,n*.06);
          const stone=p.stonePoint(.5,.5),rub=at(1.16*n,1.52,.104*n);
          p.stoneView=safeStand(r,point(stone[0]+n*sn*1.90,stone[2]+n*cs*1.90,...stone));
          p.rubbingView=safeStand(r,point(rub[0]+n*sn*1.52,rub[2]+n*cs*1.52,...rub));
        }
      }
      for(const st of stationList) {
        const pl=st.placements[0];
        const passage = st.passage && MuseumNavigation.passageAnchor(pl.scroll, st.passage);
        const anchor = passage || st;
        Object.assign(st,pl.kind==="stele"&&pl.stationIndex===st.index&&st.placements.length===1?pl.stand:safeStand(r,anchor));
      }
      const first=stationList[0];
      if(first)r.entry.lookAt=first.placements[0].lookAt;
    }

    function entryEdge(r,door) {
      const b=r.bounds;
      if(door.axis==="x")return Math.abs(door.x-b.left)<.05?"left":"right";
      return Math.abs(door.z-b.back)<.05?"back":"front";
    }
    function faceNormal(r,d) {
      return {left:[1,0],right:[-1,0],back:[0,1],front:[0,-1]}[entryEdge(r,d)];
    }
    function floorTiles(p,b,hallFloor) {
      const w=b.right-b.left,d=b.front-b.back,nx=Math.ceil(w/6),nz=Math.ceil(d/6);
      const mat=floorMaterial(hallFloor);
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
        p.flat(b.left+(i+.5)*w/nx,0,b.back+(j+.5)*d/nz,w/nx,d/nz,WHITE,mat);
    }
    const architectural=window.MuseumArchitecture({surface,canvas,random});
    function corridorBays(r) {
      const b=r.bounds,normalFor={left:[1,0],right:[-1,0],back:[0,1],front:[0,-1]};
      const spans=[],used=[];
      for(const [edge,normal] of Object.entries(normalFor)){
        const across=!normal[0],along=d=>across?d.x:d.z;
        const start=across?b.left:b.back,end=across?b.right:b.front;
        let from=start;
        const section=to=>{if(to-from>1.3)spans.push({edge,normal,from,to,across});};
        for(const d of r.doors.filter(d=>entryEdge(r,d)===edge).sort((a,b)=>along(a)-along(b))){
          section(along(d)-d.width/2-.28);from=along(d)+d.width/2+.28;
        }
        section(end);
      }
      const fits=(s,t,width)=>t-width/2>=s.from+.17 && t+width/2<=s.to-.17 &&
        used.every(q=>q.edge!==s.edge || Math.abs(t-q.t)>(width+q.width)/2+.47);
      function add(s,t,width,kind,extra={}) {
        const x=s.across?t:b[s.edge],z=s.across?b[s.edge]:t;
        used.push({...s,t,width,kind,x,z,...extra});
      }
      const covered=new Set();
      for(const d of r.doors.filter(d=>d.width>2).sort((a,b)=>b.width-a.width)) {
        const dest=rooms[d.a===r.id?d.b:d.a];
        if(!dest.show||covered.has(dest.id))continue;
        const edge=entryEdge(r,d),at=edge==="back"||edge==="front"?d.x:d.z;
        let best;
        for(const s of spans.filter(s=>s.edge===edge)) {
          for(let t=s.from+.79;t<s.to-.70;t+=.20) {
            const dist=Math.abs(t-at);
            if(fits(s,t,1.12)&&(!best||dist<best.dist))best={s,t,dist};
          }
        }
        if(!best)continue;
        add(best.s,best.t,1.12,"poster",{dest});covered.add(dest.id);
      }
      function hasOutsideSpace(s,t,width,depth) {
        const x=s.across?t:b[s.edge],z=s.across?b[s.edge]:t;
        const [nx,nz]=s.normal,outerX=x-nx*depth,outerZ=z-nz*depth;
        const rect=asBox(Math.min(x,outerX)-Math.abs(nz)*width/2+.025,Math.max(x,outerX)+Math.abs(nz)*width/2-.025,
          Math.min(z,outerZ)-Math.abs(nx)*width/2+.025,Math.max(z,outerZ)+Math.abs(nx)*width/2-.025);
        return Object.values(rooms).every(room=>{
          const n=room.bounds;
          return room===r || rect.left>=n.right || rect.right<=n.left || rect.back>=n.front || rect.front<=n.back;
        });
      }
      const longX=(b.right-b.left)>(b.front-b.back);
      for(const s of spans) {
        const length=s.to-s.from,shortEdge=longX!==s.across;
        const slots=Math.max(1,Math.floor(length/6.8));
        for(let i=0;i<slots;i++){
          const t=s.from+(i+.5)*length/slots,w=Math.min(2.55,length-.45);
          if(w<1.8||!fits(s,t,w))continue;
          const depth=1.12;
          if(hasOutsideSpace(s,t,w,depth) && (shortEdge||!used.some(q=>q.kind==="garden"&&Math.hypot(q.x-(s.across?t:b[s.edge]),q.z-(s.across?b[s.edge]:t))<8))) {
            const n=used.filter(q=>q.kind==="garden").length;
            add(s,t,w,"garden",{depth,style:(n+(r.id===dateWing?1:0))%2?"stone":"bamboo",seed:Math.round(Math.abs(t)*137)});
          } else if(!shortEdge && length>3.4 && i%2===0) add(s,t,1.5,"lattice");
        }
      }
      return used;
    }
    const corridorFittings=new Map();
    for(const corridor of Object.values(rooms).filter(r=>r.wing)) {
      const bays=corridorBays(corridor);
      corridorFittings.set(corridor.id,bays);
      corridor.landmarks=bays.filter(q=>q.kind!=="lattice").map(q=>({
        x:q.x,z:q.z,normal:q.normal,kind:q.kind==="poster"?"poster":q.style,
        title:q.kind==="poster"?q.dest.title+" · 展览海报":q.style==="bamboo"?"竹景窗":"供石窗",
        roomId:corridor.id,destination:q.dest?.id
      }));
    }
    function architecture(r,p) {
      const b=r.bounds,w=b.right-b.left,d=b.front-b.back,h=r.ceiling;
      const wall=finishMaterial(r.finish),isHall=r.id==="hall";
      floorTiles(p,b,isHall);p.flat(cx(b),h,cz(b),w,d,isHall?[.235,.215,.182]:[.14,.145,.135]);
      const bays=corridorFittings.get(r.id)||[];
      for(const edge of ["left","right","back","front"]) {
        const zWall=edge==="back"||edge==="front",normal={left:[1,0],right:[-1,0],back:[0,1],front:[0,-1]}[edge];
        const start=zWall?b.left:b.back,finish=zWall?b.right:b.front;
        const k=b[edge];
        const segment=(a,end,y,height,t,img,offset=.018)=>{
          const width=end-a;
          if(width<.005)return;
          const mid=(a+end)/2;
          p.panel(zWall?mid:k+normal[0]*offset,y,zWall?k+normal[1]*offset:mid,width,height,normal,t,img);
        };
        const solid=(a,end)=>{
          if(end<=a)return;
          const wallRun=(from,to)=>{
            const sections=Math.ceil((to-from)/5.2);
            for(let i=0;i<sections;i++){
              const s=from+(to-from)*i/sections,e=from+(to-from)*(i+1)/sections;
              segment(s,e,0,h,WHITE,wall);
            }
          };
          const local=bays.filter(q=>q.edge===edge && q.t>=a && q.t<=end).sort((l,r)=>l.t-r.t);
          let from=a;
          for(const bay of local) {
            const f=architectural.frame(p,bay.x,bay.z,normal);
            if(bay.kind==="garden"){
              const lo=bay.t-bay.width/2,hi=bay.t+bay.width/2;
              wallRun(from,lo);from=hi;
              segment(lo,hi,0,.49,WHITE,wall);segment(lo,hi,2.77,h-2.77,WHITE,wall);
              architectural.garden(f,bay.width,bay.style,bay.seed,bay.depth);
            }else if(bay.kind==="poster"){
              const pl=stations[bay.dest.id][0].placements[0];
              architectural.poster(f,bay.dest.show,works.get(pl.workId),pl.display);
            }else architectural.lattice(f,bay.width);
          }
          wallRun(from,end);
          segment(a,end,0,.20,[.21,.205,.177],null,.032);
          segment(a,end,.20,.018,BRASS,null,.035);
          segment(a,end,h-.19,.10,[.23,.218,.175],null,.034);
        };
        let cursor=start;
        const doors=r.doors.filter(door=>entryEdge(r,door)===edge).sort((m,n)=>zWall?m.x-n.x:m.z-n.z);
        for(const door of doors){
          const c=zWall?door.x:door.z;
          const lo=c-door.width/2,hi=c+door.width/2;
          solid(cursor,lo);
          const clearance=Math.min(2.72,h-.64);
          segment(lo,hi,clearance,h-clearance,WHITE,wall);
          const other=rooms[door.a===r.id?door.b:door.a];
          const group=other.show?.group || ({[dateWing]:"年代",[scriptWing]:"书体",[artistWing]:"书家"})[other.id] || "展廊";
          const title=r.show&&other.wing?"出口 · "+other.title:other.title;
          architectural.door(p,r,other,door,normal,clearance,title,group);
          // Shared floor sill and two short directional rails lead through the portal.
          const sillX=door.x+normal[0]*.43,sillZ=door.z+normal[1]*.43;
          p.flat(sillX,.009,sillZ,zWall?door.width:.56,zWall?.56:door.width,[.48,.457,.394]);
          const railX=door.x+normal[0]*.665,railZ=door.z+normal[1]*.665;
          p.flat(railX,.011,railZ,zWall?door.width:.025,zWall?.025:door.width,BRASS);
          cursor=hi;
        }
        solid(cursor,finish);
      }
      if(isHall)hallDetails(p,r);
      else if(r.wing)corridorDetails(p,r);
      else roomDetails(p,r);
    }
    function hallDetails(p,r) {
      const b=r.bounds,top=r.ceiling,x0=cx(b),south=b.front-.12;
      // Three adjoining doorways and a wall of five original-size sheets.
      for(let x=b.left+.7;x<b.right-.4;x+=1.85){
        p.box(x,top-.20,cz(b),.11,.19,b.front-b.back,[.36,.29,.208],"museumOak");
      }
      const board=architectural.frame(p,x0,south,[0,-1]);
      board.box(0,3.10,.026,4.48,.84,.10,[.32,.24,.164]);
      board.box(0,3.125,.051,4.41,.78,.10,BRASS);
      board.panel(0,3.15,.106,4.34,.73,WHITE,architectural.nameBoard("走到碑前","展廊"));
      for(const [dx,id,part] of [[-4.5,"zhang"],[-2.42,"yishan",1],[0,"li-cao-quan"],[2.42,"yishan",0],[4.5,"cuan"]]){
        const w=works.get(id),m=display(w),sheet=m.panels?.[part||0];
        const width=sheet?.width||m.width,height=sheet?.height||m.height,image=sheet?.image||m.image;
        const y=1.54-height/2,x=x0+dx,depth=mountPicture(p,x,y,south,width,height,[0,-1]);
        p.panel(x,y,south-depth,width,height,[0,-1],PAPER,image);
        p.panel(x,y-.31,south-.07,1.03,.16,[0,-1],WHITE,lettering("hall-sheet-"+id+(part||0),w.title+(id==="yishan"?(part?" · 乙":" · 甲"):""),w.era+"  /  "+w.script,"label"));
      }
      const north=b.back+.09;
      for(const [sign,text] of [[-1,"年代展览"],[1,"书体展览"]]){
        const x=x0+sign*4.25;
        p.panel(x,1.29,north,2.82,.54,[0,1],WHITE,architectural.nameBoard(text,sign<0?"年代":"书体"));
      }
      for(const side of [-1,1]){
        const x=x0+side*2.42,z=-11.25,heading=side<0?"年代廊  →":"←  书体廊";
        p.flat(x,.01,z,1.67,.53,[.29,.271,.221]);
        p.box(x,.02,z,1.42,.77,.32,[.49,.41,.30],"museumOak");
        p.box(x,.79,z,1.58,.065,.43,BRONZE);
        p.panel(x,.875,z-.08,1.70,.34,[0,-1],WHITE,architectural.nameBoard(heading,side<0?"年代":"书体"));
      }
    }
    function corridorDetails(p,r) {
      const b=r.bounds,alongX=(b.right-b.left)>(b.front-b.back);
      const span=alongX?b.right-b.left:b.front-b.back;
      const tiles=Math.ceil(span/5);
      const start=alongX?b.left:b.back;
      for(let i=0;i<tiles;i++){
        const t=start+(i+.5)*span/tiles,x=alongX?t:cx(b),z=alongX?cz(b):t;
        architectural.beam(p,r,alongX,x,z,i);
        p.flat(x,.01,z,alongX?span/tiles:.035,alongX?.035:span/tiles,[.59,.48,.31]);
      }
    }
    function roomDetails(p,r) {
      const b=r.bounds,w=b.right-b.left,d=b.front-b.back,z=cz(b);
      const accent=r.id==="song"?[.57,.67,.55]:r.id==="clerical"?[.59,.61,.60]:[.73,.58,.36];
      const xs=[b.left+.95,b.right-.95];
      for(const x of xs) {
        p.flat(x,r.ceiling-.075,z,.11,d-.9,[.56,.50,.40]);
        p.flat(x,.013,z,.025,d-1,accent);
      }
      // These architectural traces follow the display positions, so they remain consistent
      // with the physical scale and the viewing direction of each exhibition.
      const line=(x1,z1,x2,z2,width,y,t)=>{
        const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);if(!len)return;
        const nx=-dz/len*width/2,nz=dx/len*width/2;
        p.q([x1+nx,y,z1+nz],[x2+nx,y,z2+nz],[x2-nx,y,z2-nz],[x1-nx,y,z1-nz],t);
      };
      if(r.id==="timeline"){
        for(const offset of [-.34,0,.34]) {
          const x=cx(b)+w*offset,ww=Math.min(4.2,w*.15);
          p.box(x,.02,r.dividerZ,ww,.67,.16,[.45,.394,.30],"museumLimestone");
          p.box(x,.69,r.dividerZ,ww,.048,.20,BRASS);
          for(const end of [-1,1])p.box(x+end*(ww-.06)/2,.738,r.dividerZ,.055,1.3,.10,BRONZE);
          p.box(x,2.038,r.dividerZ,ww,.05,.11,BRONZE);
        }
      }else if(r.id==="five-scripts"){
        const sides=stations[r.id].filter(s=>!s.optional).map(s=>s.placements[0]);
        for(const [index,a] of sides.entries()) {
          const next=sides[(index+1)%sides.length];
          line(a.x,a.z,next.x,next.z,.07,.022,[.71,.58,.38]);
          line(a.x,a.z,next.x,next.z,.27,r.ceiling-.20,[.38,.325,.242]);
          line(a.x,a.z,next.x,next.z,.038,r.ceiling-.205,[.84,.74,.57]);
        }
      }else if(r.id==="seal"){
        for(const wall of r.sealWalls) {
          p.box(wall.x,0,wall.z,wall.width,2.92,.10,[.75,.77,.70],finishMaterial(r.finish));
          p.box(wall.x,2.90,wall.z+wall.normal*.06,wall.width,.045,.04,[.76,.70,.52]);
        }
        const first=r.placements[0];
        line(b.left+1,first.z+first.normal*1.89,b.right-1,first.z+first.normal*1.89,.037,.021,accent);
      }else if(r.id==="ou-yan-liu"){
        const main=stations[r.id].filter(s=>!s.optional).flatMap(st=>st.placements);
        // The three tilted cradles share a curved base and an inner viewing arc.
        for(let i=0;i<main.length-1;i++){
          const a=main[i],c=main[i+1];
          line(a.x,a.z,c.x,c.z,.055,.016,[.49,.44,.33]);
          line(a.x,a.z+1.46,c.x,c.z+1.46,.046,.025,[.70,.60,.42]);
        }
      }else if(r.id==="ming"){
        p.flat(cx(b)-w*.22,3.15,z,w*.44,d-.8,[.26,.24,.19]);
        p.box(cx(b),3.14,z,.16,.14,d-.77,[.45,.35,.24],"museumOak");
      }else if(r.id==="qin-han"||r.id==="wei-sui"){
        const sign=r.id==="qin-han"?-1:1;
        line(cx(b)-w*.31,z+3.0,cx(b),z+.35,.04,.019,accent);
        line(cx(b),z+.35,cx(b)+w*.31,z+sign*2.95,.04,.019,accent);
      }else if(r.id==="song-masters"||r.id==="wang-lineage"){
        const a=stations[r.id].filter(st=>!st.optional).map(st=>st.placements[0]);
        for(let i=0;i<a.length;i++){
          const v=a[i],t=a[(i+1)%a.length];
          line(v.x,v.z,t.x,t.z,.04,.013,accent);
        }
      }
      if(r.id==="tang"||r.id==="yan-solo"){
        const gap=w/5;
        for(let i=0;i<5;i++)p.box(b.left+(i+.5)*gap,r.ceiling-.25,z,.19,.22,d,[.27,.243,.189],"museumOak");
      } else if(r.id==="song"||r.id==="song-masters"||r.id==="huang-solo"){
        for(let i=0;i<3;i++)p.flat(cx(b)+(i-1)*w/3,r.ceiling-.045,z,.37,d-1.65,[.43,.40,.30]);
      } else if(r.id==="qing"||r.id==="ming"){
        for(const sign of [-1,1])p.panel(cx(b),r.ceiling-.8,z+sign*(d/2-.09),w-.63,.42,[0,-sign],[.36,.275,.205],"museumOak");
      }
    }
    function scrollRod(p,x,y,z,length) {
      // Axles lie across the width of the silk. Turned end caps catch the
      // light at either end when seen obliquely from the neighbouring section.
      const radius=.014;
      function spindle(start,end,r,tint) {
        const section=(angle,depth)=>[x+r*Math.cos(angle),y+r*Math.sin(angle),z+depth];
        for(let i=0;i<10;i++) {
          const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
          const shade=.81+.17*Math.sin((a+b)/2);
          p.q(section(a,start),section(a,end),section(b,end),section(b,start),tint.map(c=>c*shade));
        }
      }
      spindle(-length/2,length/2,radius,[.46,.33,.19]);
      for(const side of [-1,1]) {
        const end=side*length/2;
        spindle(end,end+side*.023,.017,BRASS);
      }
    }
    function art(r,pl,p,faces) {
      const d=pl.display,n=pl.normal,[x,z]=[pl.x,pl.z],w=works.get(pl.workId),face=[0,n];
      const rollLabel=d.rolls?.length>1?"两卷分陈":d.rolls?.[0].scale.label;
      const label=lettering("work-"+w.id+(d.rolls?"-table":""),w.title,(w.era||"")+"  ·  "+w.script+"  ·  "+(rollLabel || {rock:"估算岩面",stele:"原石模型",screen:"原图比例",leaf:"本期开页",scroll:"手卷本幅",wall:"原寸展幅"}[d.kind]),"label");
      const shadow=(width,depth)=>p.flat(x,.012,z,width+.15,depth+.15,[.235,.228,.195]);
      const litBar=(width,y,dz)=>p.box(x,y,z+n*dz,width,.026,.034,[.80,.71,.53]);
      function uprightTexture(xx,y,zz,width,height,image,aspect) {
        let iw=width,ih=height;
        if(aspect){iw=Math.min(width,height*aspect);ih=iw/aspect;}
        p.panel(xx,y+(height-ih)/2,zz,iw,ih,face,PAPER,image);
      }
      if(d.rolls) {
        const top=.974,half=d.width/2,caseDepth=d.depth,near=z+n*caseDepth/2;
        // The slim table edge follows the real length of the mounted paper.
        // Trestles repeat along long runs, leaving the floor visible underneath.
        const bays=Math.max(1,Math.ceil((d.width-.19)/1.85));
        for(const side of [-1,1]) {
          const rim=z+side*(caseDepth/2-.057);
          p.box(x,top-.178,rim,d.width-.11,.07,.033,[.37,.265,.18],"museumOak");
          p.box(x,top-.169,rim+side*.018,d.width-.15,.009,.005,[.57,.423,.27]);
        }
        for(let i=0;i<=bays;i++) {
          const u=(i/bays-.5)*(d.width-.19);
          for(const side of [-1,1]){
            const legZ=z+side*(caseDepth/2-.09);
            p.box(x+u,.035,legZ,.058,top-.125,.056,[.33,.25,.175],"museumOak");
            // Short stepped shoulders connect the legs to the recessed apron.
            const inset=i===0?.048:i===bays?-.048:0;
            p.box(x+u+inset,top-.219,legZ,.164,.052,.06,[.41,.30,.205],"museumOak");
          }
          p.box(x+u,.16,z,.044,.048,caseDepth-.14,[.40,.30,.205],"museumOak");
        }
        p.box(x,top-.112,z,d.width,.083,caseDepth,[.52,.404,.28],"museumOak");
        p.box(x,top-.031,z,d.width-.018,.028,caseDepth-.018,[.63,.54,.396]);
        p.flat(x,top,z,d.width-.04,caseDepth-.042,[.93,.91,.82],silkMaterial(true));
        for(const [i,roll] of d.rolls.entries()) {
          const mid=x+n*roll.offset,lo=top+.009;
          const imageWidth=roll.scale.imageWidth ?? roll.length;
          const imageOffset=roll.scale.imageOffset ?? 0;
          const imageHeight=roll.scale.imageHeight ?? imageWidth/roll.aspect;
          const partX=metres=>mid+n*(metres-roll.length/2);
          const edge=fraction=>partX(imageOffset+fraction*imageWidth);
          const front=z+n*imageHeight/2,back=z-n*imageHeight/2;
          // The documented object can extend beyond the photographs. That
          // length remains inspectable as a neutral support with a separate label.
          const unseen=[[0,imageOffset],[imageOffset+imageWidth,roll.length]];
          for(const [a,b] of unseen) {
            if(b-a<.006)continue;
            const center=partX((a+b)/2);
            p.flat(center,lo-.002,z,b-a,roll.paperDepth,[.82,.80,.72]);
            const tag=lettering("roll-unseen-"+w.id+"-"+i,"此段未入镜","","label");
            p.panel(center,top-.105,near+n*.003,Math.min(.41,Math.max(.19,b-a)),.085,face,WHITE,tag);
          }
          // Each section has a permanent place in world space. The overview
          // and its close-up image use exactly the same photographic UVs.
          const tiles=window.MuseumAssetIndex?.[roll.image]?.tiles;
          const ranges=tiles?.length ? tiles : [[0,1]];
          for(const [j,[a,b]] of ranges.entries()) {
            p.q([edge(a),lo,front],[edge(b),lo,front],[edge(b),lo,back],[edge(a),lo,back],
              PAPER,roll.image,1,{uvs:[a,1,b,1,b,0,a,1,b,0,a,0],rollTile:tiles?.length?j:undefined});
          }
          // End rods sit outside the photographed area, without covering a character.
          for(const side of [-1,1]){
            const rx=mid+side*(roll.length/2+.024);
            scrollRod(p,rx,top+.018,z,roll.paperDepth+.056);
          }
          if(d.rolls.length>1) {
            const tag=lettering("roll-number-"+w.id+"-"+i,roll.title,roll.scale.label,"label");
            p.panel(edge(.94),top-.105,near+n*.002,Math.min(.36,roll.length*.6),.071,face,WHITE,tag);
          }
        }
        const labelW=Math.min(.75,d.width-.07),labelX=x+n*(half-.055-labelW/2);
        p.panel(labelX,.74,near+n*.008,labelW,.145,face,WHITE,label);
        return;
      }
      const hanging=!!w.archive && d.height>d.width*1.55 &&
        /立轴|中堂|右轴|诗轴/.test((w.archive.scope||"")+" "+w.title) && !/装裱全幅/.test(w.archive.scope||"");
      const placeSheet=(baseZ,bottom,drawnZ)=>{
        if(d.panels) {
          let along=-d.width/2;
          for(const sheet of d.panels){
            const u=along+sheet.width/2,lo=pl.y-sheet.height/2;
            const relief=mountPicture(p,x+n*u,lo,baseZ,sheet.width,sheet.height,face);
            p.panel(x+n*u,lo,baseZ+n*relief,sheet.width,sheet.height,face,PAPER,sheet.image);
            along+=sheet.width+.12;
          }
        }else uprightTexture(x,bottom,drawnZ,d.width,d.height,d.image,d.aspect);
      };
      if(pl.supplemental) {
        const bottom=pl.y-d.height/2;
        if(d.kind==="screen"){
          p.box(x,bottom-.043,z,d.width+.092,d.height+.086,.08,[.26,.263,.245]);
          p.panel(x,bottom,z+n*.043,d.width,d.height,face,[.10,.105,.10]);
          if(d.excerpt) {
            const cropH=d.width/(d.aspect*d.excerpt.span),left=d.excerpt.from,right=left+d.excerpt.span;
            p.panel(x,bottom+.025+cropH+.035,z+n*.046,d.width,d.overview,face,PAPER,d.image);
            p.panel(x,bottom+.025,z+n*.046,d.width,cropH,face,PAPER,d.image,1,
              {uvs:[left,1,right,1,right,0,left,1,right,0,left,0]});
          } else uprightTexture(x,bottom,z+n*.046,d.width,d.height,d.image,d.aspect);
        }else{
          const depth=d.panels?0:mountPicture(p,x,bottom,z,d.width,d.height,face,hanging);
          placeSheet(z,bottom,z+n*depth);
        }
        const sub=d.excerpt?"上栏全图  /  下栏"+(pl.studyIndex===2?"左部":"右部")+"选段":d.kind==="screen"?(pl.studyIndex?"馆藏分图 "+(pl.studyIndex+1):"对读影像")+"  /  数字阅览":(w.era||"")+"  /  对读本幅";
        const labelY=Math.max(.09,bottom-(hanging?.44:.37));
        p.panel(x,labelY,z+n*.078,.87,.17,face,WHITE,lettering("companion-"+w.id+"-"+(pl.studyIndex||0),w.title,sub,"label"));
        return;
      }
      if(d.kind==="rock") {
        const sx=x-1.04*n,rx=x+1.16*n;
        shadow(4.53,.97);
        p.box(sx,.025,z,2.33,.19,.73,[.40,.38,.33],"museumLimestone");
        const rock={x:0,y:.215,z:0,width:2.05,height:2.61};
        if(helpers.makeStoneRelief) {
          for(const model of helpers.makeStoneRelief(rock)) {
            const verts=model.vertices.map((v,j)=>j%3===0?sx+n*v:j%3===2?z+n*v:v);
            faces.push({...model,vertices:verts,center:[sx,1.52,z],artworkPart:"instance-"+model.artworkPart});
          }
        } else p.panel(sx,.215,z,2.05,2.61,face,PAPER,"cliff",1,{relief:true});
        p.box(rx,.24,z,2.02,2.59,.16,[.46,.41,.34],"museumOak");
        const windowDepth=mountPicture(p,rx,.395,z+n*.088,1.73,2.25,face);
        p.panel(rx,.395,z+n*(.088+windowDepth),1.73,2.25,face,PAPER,"rubbing");
        p.panel(rx,.12,z+n*.12,.79,.17,face,WHITE,label);
        return;
      }
      if(d.kind==="stele") {
        shadow(1.6,1.05);
        p.box(x,.02,z,1.48,.23,.84,[.42,.39,.33],"museumLimestone");
        p.box(x,.25,z,.92,2.68,.25,[.39,.35,.30],"museumLimestone");
        p.panel(x,.25,z+n*.128,.92,2.68,face,[.99,.96,.90],"steleA");
        p.panel(x,.25,z-n*.128,.92,2.68,[0,-n],[.86,.85,.80],"steleB");
        p.panel(x,.04,z+n*.43,.71,.175,face,WHITE,label);
        return;
      }
      if(d.kind==="scroll") {
        const mount=pl.scroll,len=mount.length;
        shadow(len+.65,1.02);
        p.box(x,.015,z,len+.40,.10,.73,DARK);
        p.box(x,.115,z,len+.64,.76,.89,[.48,.40,.30],"museumOak");
        p.box(x,.875,z,len+.70,.089,.94,BRONZE);
        const padding=.14;
        p.flat(x,.967,z,len+.62,.89,[.50,.42,.30]);
        p.flat(x,.970,z,len+.55,mount.depth+padding*2,WHITE,silkMaterial(true));
        p.flat(x,.975,z,len+.07,mount.depth+.045,[.81,.72,.54]);
        for(const side of [-1,1]) {
          p.flat(x+side*(len/2+.09),.977,z,.042,mount.depth+.18,[.55,.44,.29]);
          p.flat(x+side*(len/2+.126),.978,z,.012,mount.depth+.18,[.87,.77,.56]);
        }
        p.flat(x,mount.y-.003,z,len,mount.depth,[.88,.83,.70],null,1,{handscroll:"backing",mount});
        p.flat(x,mount.y,z,mount.imageFit[0],mount.imageFit[1],PAPER,mount.image,1,{handscroll:"paper",mount});
        if(helpers.appendHandscrollRoller)helpers.appendHandscrollRoller(faces,mount);
        for(const side of [-1,1]){
          const end=x+side*(len+.65)/2;
          p.box(end,1.168,z,.017,.012,.89,[.48,.46,.38]);
          for(const corner of [-1,1])p.box(end,.966,z+corner*.444,.017,.207,.017,[.48,.46,.38]);
          p.box(x,1.168,z+side*.451,len+.65,.012,.015,[.60,.55,.43]);
        }
        p.flat(x,1.18,z,len+.65,.91,[.59,.70,.68],null,.024);
        p.panel(x,.66,z+n*.45,Math.min(.75,len+.3),.17,face,WHITE,label);
        return;
      }
      if(d.kind==="leaf") {
        const rack=d.width,paperH=d.height,tilt=.68;
        const rear=z-n*paperH*.5*Math.cos(tilt),near=z+n*paperH*.5*Math.cos(tilt);
        const lo=.99,hi=lo+paperH*Math.sin(tilt),paperW=d.paperWidth;
        shadow(rack,.83);
        p.box(x,.02,z,rack-.11,.11,.54,DARK);
        p.box(x,.13,z,rack-.06,.70,.65,[.52,.45,.33],"museumOak");
        p.box(x,.83,z,rack,.13,.75,BRONZE);
        const inclined=(width,otherH,offset,t,img)=>{
          const midY=(lo+hi)/2+offset,top=midY+otherH*Math.sin(tilt)/2,bottom=midY-otherH*Math.sin(tilt)/2;
          const front=z+n*otherH*Math.cos(tilt)/2,back=z-n*otherH*Math.cos(tilt)/2;
          p.q([x-n*width/2,bottom,front],[x+n*width/2,bottom,front],[x+n*width/2,top,back],[x-n*width/2,top,back],t,img);
        };
        inclined(paperW+.195,paperH+.137,-.028,[.32,.235,.152]);
        inclined(paperW+.16,paperH+.111,-.020,WHITE,silkMaterial());
        inclined(paperW+.044,paperH+.044,-.011,[.89,.84,.71]);
        inclined(paperW+.016,paperH+.014,-.005,[.72,.65,.51]);
        const iw=Math.min(paperW,paperH*d.aspect);
        inclined(iw,iw/d.aspect,0,PAPER,d.image);
        p.panel(x,.65,z+n*.335,Math.min(rack-.06,.79),.17,face,WHITE,label);
        litBar(rack,1.03,-.41);
        return;
      }
      const isScreen=d.kind==="screen",bottom=pl.y-d.height/2,total=d.width+.20;
      shadow(total+.14,.32);
      if(isScreen) {
        p.box(x,.02,z,total*.58,.10,.38,DARK);
        p.box(x,.12,z,.135,Math.max(.12,bottom-.10),.12,BRONZE);
        p.box(x,bottom-.062,z,total-.065,d.height+.124,.11,[.21,.222,.209]);
        p.panel(x,bottom,z+n*.059,d.width,d.height,face,[.095,.102,.101]);
        uprightTexture(x,bottom,z+n*.064,d.width,d.height,d.image,d.aspect);
        p.panel(x,bottom-.30,z+n*.07,.77,.18,face,WHITE,label);
      } else {
        // A slim freestanding exhibition wall supplies a lit backing even where there is no perimeter wall.
        const top=Math.min(r.ceiling-.17,Math.max(2.52,bottom+d.height+.24));
        const wallWidth=Math.max(1.04,total+.31);
        p.box(x,.012,z,wallWidth,top,.19,[.71,.68,.60],finishMaterial(r.finish));
        const baseZ=z+n*.114;
        const profile=d.panels?0:mountPicture(p,x,bottom,baseZ,d.width,d.height,face,hanging);
        placeSheet(baseZ,bottom,baseZ+n*profile);
        p.panel(x,Math.max(.055,bottom-(hanging?.46:.37)),z+n*.158,Math.min(.79,wallWidth-.07),.17,face,WHITE,label);
        p.box(x,top-.05,z+n*.114,wallWidth-.08,.027,.035,[.70,.60,.43]);
      }
    }
    const newRooms=Object.values(rooms);
    const envelope=Object.values(rooms).map(r=>r.bounds);
    const bounds={left:Math.min(...envelope.map(b=>b.left)),right:Math.max(...envelope.map(b=>b.right)),
      back:Math.min(...envelope.map(b=>b.back)),front:Math.max(...envelope.map(b=>b.front))};
    function roomAt(x,z) {
      const r=newRooms.find(r=>contains(r.bounds,x,z));
      if(r)return r.id;
      return null;
    }
    const wallMargin=.20, portalCrossing=.205;
    // A straight line can change its collision state only when crossing one of these
    // axis coordinates. The path finder checks the intervals exactly, even at corners.
    const floorCuts={x:[],z:[]};
    function addRectangleCuts(b) {
      floorCuts.x.push(b.left,b.right);
      floorCuts.z.push(b.back,b.front);
    }
    for(const r of newRooms) {
      const b=r.bounds;
      addRectangleCuts(b);
      addRectangleCuts(asBox(b.left+wallMargin,b.right-wallMargin,b.back+wallMargin,b.front-wallMargin));
      r.obstacles.forEach(addRectangleCuts);
    }
    for(const d of portals) {
      const clearWidth=d.width/2-wallMargin;
      const xHalf=d.axis==="x"?portalCrossing:clearWidth;
      const zHalf=d.axis==="z"?portalCrossing:clearWidth;
      addRectangleCuts(asBox(d.x-xHalf,d.x+xHalf,d.z-zHalf,d.z+zHalf));
    }
    function walkable(x,z) {
      const r=newRooms.find(r=>contains(r.bounds,x,z));
      if(!r || blocked(r,x,z))return false;
      const b=r.bounds;
      if(x>b.left+wallMargin&&x<b.right-wallMargin&&z>b.back+wallMargin&&z<b.front-wallMargin)return true;
      for(const door of r.doors) {
        const cross=door.axis==="x"?Math.abs(x-door.x):Math.abs(z-door.z);
        const side=door.axis==="x"?Math.abs(z-door.z):Math.abs(x-door.x);
        if(cross<=portalCrossing&&side<door.width/2-wallMargin)return true;
      }
      return false;
    }
    function facesFor(id) {
      if(buckets.has(id))return buckets.get(id);
      const r=rooms[id],faces=[],p=painter(faces);
      architecture(r,p);
      for(const instance of r.placements) {
        const first=faces.length;
        art(r,instance,p,faces);
        const d=instance.display,images=new Set([d.image,...(d.panels || d.rolls || []).map(sheet=>sheet.image)]);
        for(let j=first;j<faces.length;j++){
          const f=faces[j];
          if(f.image&&(images.has(f.image)||f.relief||(d.kind==="stele"&&f.image==="steleB")||(d.kind==="rock"&&f.image==="rubbing")))f.picturePlacement=instance.id;
        }
        if(instance.angle) {
          const cs=Math.cos(instance.angle),sn=Math.sin(instance.angle);
          const transform=(array,i)=>{
            const dx=array[i]-instance.x,dz=array[i+2]-instance.z;
            array[i]=instance.x+cs*dx+sn*dz;array[i+2]=instance.z-sn*dx+cs*dz;
          };
          for(let j=first;j<faces.length;j++){
            const f=faces[j];
            for(let v=0;v<f.vertices.length;v+=3)transform(f.vertices,v);
            transform(f.center,0);
          }
        }
      }
      const merged=mergeArchitecture(faces);buckets.set(id,merged);
      return merged;
    }
    function sceneFor(x,z) {
      const id=roomAt(x,z)||"hall",r=rooms[id];
      const ids=new Set([id]);
      for(const d of r.doors) {
        const adjacent=d.a===id?d.b:d.a;
        if(id==="hall"||Math.hypot(d.x-x,d.z-z)<(r.wing?15:12)) {
          ids.add(adjacent);
          if(rooms[adjacent].wing)for(const next of rooms[adjacent].doors){
            if(Math.hypot(next.x-x,next.z-z)<11)
              ids.add(next.a===adjacent?next.b:next.a);
          }
        }
      }
      const key=[...ids].sort().join("|");
      if(!scenes.has(key)){
        const roomGroups=[...ids].map(id=>({id,faces:facesFor(id)}));
        const scene=roomGroups.flatMap(group=>group.faces);
        scene.roomGroups=roomGroups;
        if(scenes.size>8)scenes.delete(scenes.keys().next().value);
        scenes.set(key,scene);
      }
      return scenes.get(key);
    }
    function refreshStone() {
      for(const p of placements)if(p.kind==="rock")buckets.delete(p.roomId);
      scenes.clear();
    }
    return {start,rooms,placements,stations,portals,bounds,floorCuts,roomAt,walkable,atFloor:walkable,
      sceneFor,facesFor,refreshStone,materials:creates};
  }
  function scrollPaper(mount,layout) {
    const [w,h]=mount.imageFit;
    const imageLeft=mount.x-w/2,right=mount.x+w/2,left=Math.min(right,Math.max(imageLeft,layout.left));
    const u=(left-imageLeft)/w,z1=mount.z+h/2,z2=mount.z-h/2,y=mount.y;
    return {vertices:[left,y,z1,right,y,z1,right,y,z2,left,y,z1,right,y,z2,left,y,z2],
      uvs:[u,1,1,1,1,0,u,1,1,0,u,0]};
  }
  window.MuseumRooms={build,scrollPaper};
})();
