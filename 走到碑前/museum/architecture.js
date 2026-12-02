"use strict";

window.MuseumArchitecture = function museumArchitecture({surface, canvas, random}) {
  const wood=[.285,.197,.129], edge=[.50,.352,.214], bronze=[.45,.366,.257], gilt=[.73,.605,.396];
  const white=[1,1,1], ink=[.157,.169,.151], pale=[.78,.741,.63];
  const seals={"年代":"纪年","书体":"书法","书家":"墨迹","展廊":"游观"};
  const schemes={
    "年代":["#463327","#805f42","#f5dbac","#e9c688"],
    "书体":["#243d39","#41605a","#ede9cd","#cbcfaa"],
    "书家":["#e0d3b5","#c4ac83","#392b22","#714e32"],
    "展廊":["#39423c","#535b4e","#eee4c9","#d4c3a0"]
  };
  const serif='"Songti SC","STSong","SimSun",serif';
  const brush='"Kaiti SC","STKaiti","KaiTi",'+serif;
  function fitted(c,text,width,size,family,weight="500") {
    c.font=weight+" "+size+"px "+family;
    while(size>11 && c.measureText(text).width>width) c.font=weight+" "+(--size)+"px "+family;
  }
  function seal(c,text,x,y,size) {
    c.fillStyle="#933f2b";c.fillRect(x,y,size,size);
    c.strokeStyle="#dcc4a0";c.lineWidth=1;c.strokeRect(x+2,y+2,size-4,size-4);
    c.fillStyle="#f4ddbb";c.textAlign="center";c.textBaseline="middle";
    c.font='600 '+Math.round(size*.39)+'px '+serif;
    for(let i=0;i<2;i++)c.fillText(text[i],x+size/2,y+size*(i?.73:.29));
  }
  function nameBoard(title,group) {
    const tones=schemes[group];
    return surface("room-sign-gate-"+group+"-"+title,()=>canvas(768,144,(c,w,h)=>{
      const field=c.createLinearGradient(0,0,w,h);field.addColorStop(0,tones[0]);field.addColorStop(.45,tones[1]);field.addColorStop(1,tones[0]);
      c.fillStyle=field;c.fillRect(0,0,w,h);
      const rng=random(2102);
      for(let i=0;i<350;i++){
        c.fillStyle=i%3?"rgba(0,0,0,.025)":"rgba(255,238,201,.046)";
        c.fillRect(rng()*w,rng()*h,13+rng()*125,rng()+.2);
      }
      c.strokeStyle=tones[3];c.lineWidth=2;
      c.strokeRect(8,8,w-16,h-16);
      for(const x of [16,w-16])for(const y of [16,h-16]){
        c.save();c.translate(x,y);c.scale(x<50?1:-1,y<50?1:-1);
        c.beginPath();c.moveTo(0,28);c.lineTo(0,0);c.lineTo(42,0);c.lineTo(42,6);
        c.lineTo(12,6);c.lineTo(12,16);c.lineTo(6,16);c.lineTo(6,7);c.stroke();c.restore();
      }
      c.textBaseline="middle";c.textAlign="center";
      fitted(c,title,w-136,91,brush,"600");
      c.fillStyle=group==="书家"?"#eddfc2":"#32281c";c.fillText(title,w/2-7,h*.515+2);
      c.fillStyle=tones[2];c.fillText(title,w/2-7,h*.515);
      seal(c,seals[group],w-62,h*.55,29);
    }));
  }
  // Local u runs to the viewer's right, v upwards and d into the corridor.
  function frame(p,x,z,normal) {
    const [nx,nz]=normal,point=(u,y,d)=>[x+nz*u+nx*d,y,z-nx*u+nz*d];
    const panel=(u,y,d,w,h,t,img,extra)=>{const a=point(u,y,d);p.panel(a[0],y,a[2],w,h,normal,t,img,1,extra);};
    const box=(u,y,d,w,h,depth,t,img)=>{const a=point(u,y,d);p.box(a[0],y,a[2],nx?depth:w,h,nx?w:depth,t,img);};
    const quad=(a,b,c,e,t,img,extra)=>p.q(point(...a),point(...b),point(...c),point(...e),t,img,1,extra);
    return {panel,box,quad};
  }
  function door(p,r,other,portal,normal,head,title,group) {
    const f=frame(p,portal.x,portal.z,normal),side=portal.width/2;
    const available=r.ceiling-head, h=Math.min(.56,available-.08), w=Math.min(title.length>6?3.25:2.85,portal.width+.45);
    const y=head+(available-h)*.38;
    const bearing=group==="书体"?[.31,.34,.279]:group==="书家"?[.30,.211,.158]:[.36,.266,.179];
    // Hardwood jambs sit outside the opening, with a brass foot and returned lintel.
    for(const sign of [-1,1]) {
      const u=sign*(side+.064);
      f.box(u,.02,.065,.12,head-.02,.085,wood);
      f.box(u,.02,.084,.137,.21,.105,bronze);
      f.panel(u,head-.57,.116,.035,.53,gilt);
      f.box(u,head-.08,.074,.26,.09,.12,bearing);
      f.box(u,head,.089,.41,.065,.142,edge);
    }
    f.box(0,head+.055,.081,portal.width+.50,.085,.13,bearing);
    f.box(0,y-.022,.083,w+.063,h+.058,.11,wood);
    f.box(0,y-.007,.096,w+.026,h+.024,.108,gilt);
    f.panel(0,y,.155,w,h,white,nameBoard(title,group));
  }
  function posterPaper(show,work) {
    return surface("room-sign-print-"+show.id,()=>canvas(448,672,(c,w,h)=>{
      const group=show.group,field=c.createLinearGradient(0,0,w,h);
      field.addColorStop(0,"#eee6d1");field.addColorStop(.75,"#f4eddb");field.addColorStop(1,"#dfd4ba");
      c.fillStyle=field;c.fillRect(0,0,w,h);
      const rng=random(43);
      for(let k=0;k<5200;k++){c.fillStyle=k%2?"rgba(86,64,41,.055)":"rgba(255,255,242,.14)";c.fillRect(rng()*w,rng()*h,2+rng()*6,.48);}
      c.fillStyle="#805a3e";c.font='500 20px '+serif;c.fillText(group+"展",30,45);
      c.textAlign="left";c.fillStyle="#332c24";fitted(c,show.title,w-74,48,brush,"600");c.fillText(show.title,29,108);
      c.fillStyle="#93846a";c.fillRect(30,131,w-60,2);c.fillRect(30,551,w-60,1.5);
      const caption="《"+work.title+"》";
      c.fillStyle="#373c32";fitted(c,caption,w-65,32,serif);c.fillText(caption,30,600);
      c.fillStyle="#716951";fitted(c,[work.era,work.script,"馆藏影像局部"].filter(Boolean).join("  ·  "),w-74,20,serif);c.fillText([work.era,work.script,"馆藏影像局部"].filter(Boolean).join("  ·  "),30,636);
      seal(c,seals[group],w-56,23,27);
    }));
  }
  function poster(f,show,work,d) {
    const sheet=d.panels?.[0],image=sheet?.image||d.image;
    const index=window.MuseumAssetIndex?.[image];
    if(!image||!index)return;
    const w=.99,h=1.485,y=.80,key=posterPaper(show,work);
    f.box(0,y-.028,.064,w+.078,h+.056,.083,wood);
    f.panel(0,y-.012,.109,w+.027,h+.025,gilt);
    f.panel(0,y,.112,w,h,white,key);
    const iw=w*388/448,ih=h*380/672,ratio=index.w/index.h;
    const fracU=Math.min(1,iw/(ih*ratio)),fracV=Math.min(1,ih*ratio/iw);
    const cx=ratio>3?.6:.50,cy=.49;
    const l=Math.max(0,Math.min(1-fracU,cx-fracU/2)),top=Math.max(0,Math.min(1-fracV,cy-fracV/2));
    const right=l+fracU,bt=top+fracV;
    f.panel(0,y+h*141/672,.115,iw,ih,white,image,{uvs:[l,bt,right,bt,right,top,l,bt,right,top,l,top]});
  }
  function plaster() {
    return surface("room-finish-garden-plaster",()=>canvas(512,512,(c,w,h)=>{
      const grad=c.createRadialGradient(w*.64,h*.21,32,w*.52,h*.43,w*.76);
      grad.addColorStop(0,"#e5e1cc");grad.addColorStop(.53,"#c5c8b2");grad.addColorStop(1,"#989e8d");
      c.fillStyle=grad;c.fillRect(0,0,w,h);const rng=random(7362);
      for(let n=0;n<14500;n++){const y=rng()*h;c.fillStyle=rng()>.48?"rgba(72,75,64,.057)":"rgba(252,244,213,.13)";c.fillRect(rng()*w,y,1+rng()*4,1+rng());}
    }));
  }
  function gravel() {
    return surface("room-finish-garden-gravel",()=>canvas(256,256,(c,w,h)=>{
      c.fillStyle="#9e9b86";c.fillRect(0,0,w,h);const rng=random(3168);
      for(let n=0;n<5200;n++){const x=rng()*w,y=rng()*h,a=.6+rng()*3,b=.5+rng()*1.4;
        c.fillStyle=n%2?"#807f71":"#b5b09b";c.beginPath();c.ellipse(x,y,a,b,rng()*3,0,Math.PI*2);c.fill();}
    }));
  }
  function bamboo(f,seed,width,far) {
    const rng=random(seed),colors=[[.209,.312,.199],[.277,.363,.204],[.37,.425,.235],[.174,.282,.193],[.239,.371,.229]];
    const envelope=width*.465;
    for(let stem=0;stem<7;stem++){
      const base=(stem/6-.50)*width*.69+(rng()-.5)*.19,lean=(rng()-.5)*.52,top=1.45+rng()*.80;
      const depth=far*.32+rng()*far*.36,r=.014+rng()*.017;
      const side=i=>base+lean*i+.07*Math.sin(i*Math.PI);
      const stick=(a,b,thick,tone)=>{
        f.quad([a[0]-thick,a[1],a[2]],[a[0]+thick,a[1],a[2]],[b[0]+thick*.69,b[1],b[2]],[b[0]-thick*.69,b[1],b[2]],tone);
      };
      for(let j=0;j<8;j++){
        const a=j/8,b=(j+1)/8,l=[side(a),.40+top*a,depth],h=[side(b),.40+top*b,depth];
        stick(l,h,r,colors[(stem+1)%5]);stick([l[0]+r*.82,l[1],depth+.007],[h[0]+r*.5,h[1],depth+.007],r*.17,colors[2]);
        f.panel(h[0],h[1]-.008,depth+.012,r*2.17,.012,colors[0]);
        if(j<3)continue;
        const sign=(j+stem)%2?-1:1,reach=.12+rng()*.23;
        const tip=[Math.max(-envelope,Math.min(envelope,h[0]+reach*sign)),h[1]+.06+rng()*.12,depth+.02];
        stick(h,tip,.006,colors[1]);
        for(let k=0;k<5;k++){
          const q=k*.17+.18,u=h[0]+(tip[0]-h[0])*q,y=h[1]+(tip[1]-h[1])*q;
          const dx=(k===1?-sign:sign)*(.065+rng()*.14),dy=(k%3===0?.085:-.04)-rng()*.10;
          const dest=Math.max(-envelope,Math.min(envelope,u+dx)),mx=u+(dest-u)*.53,my=y+dy*.42;
          f.quad([u,y,depth+.025],[mx,my+.018,depth+.056],[dest,y+dy,depth+.035],[mx,my-.019,depth+.066],colors[(stem+k)%5]);
        }
      }
    }
  }
  let limestoneMesh;
  function scholarSurface() {
    return surface("room-finish-garden-rock",()=>canvas(256,256,(c,w,h)=>{
      c.fillStyle="#81877c";c.fillRect(0,0,w,h);
      const rng=random(99021);
      for(let i=0;i<6800;i++){
        const light=rng()>.48;c.fillStyle=light?"rgba(220,219,194,.17)":"rgba(38,47,41,.20)";
        c.beginPath();c.ellipse(rng()*w,rng()*h,.4+rng()*2,.31+rng()*1.4,-.63,0,Math.PI*2);c.fill();
      }
      for(let i=0;i<31;i++){
        const x=rng()*w,y=rng()*h;
        c.strokeStyle=i%3?"rgba(196,198,174,.23)":"rgba(34,47,41,.16)";c.lineWidth=.4+rng();
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-4,y+8,x-6,y+12,x-2+rng()*11,y+30+rng()*13);c.stroke();
      }
    }));
  }
  // Sample the eroded limestone body once. Each of the three inclined apertures
  // goes all the way through, so parallax reveals the pale wall behind it.
  function makeLimestone() {
    const blend=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
    const lumps=[[-.06,.20,.01,.27,.31,.19],[-.17,.55,-.01,.31,.42,.255],
      [.12,.66,.01,.32,.43,.215],[.05,.94,-.02,.26,.42,.22],[.20,1.13,-.06,.25,.33,.23],
      [-.115,1.29,.01,.32,.34,.235],[-.17,1.57,-.025,.38,.27,.23],
      [.11,1.62,0,.29,.24,.21],[-.36,1.68,-.02,.145,.22,.155],[.205,1.74,-.03,.16,.18,.145]];
    function field(x,y,z) {
      let d=5;
      for(const [cx,cy,cz,rx,ry,rz] of lumps){
        const radius=Math.hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz);
        d=blend(d,(radius-1)*Math.min(rx,ry,rz),.08);
      }
      for(const [cx,cy,rx,ry] of [[-.029,.55,.115,.17],[.03,1.285,.152,.107],[-.28,1.6,.058,.07]]){
        const u=x-cx-z*.19+(y-cy)*.28,v=y-cy+z*.10;
        const opening=(Math.hypot(u/rx,v/ry)-1)*Math.min(rx,ry);
        d=-blend(-d,opening,.037);
      }
      const surface=Math.sin(x*24+z*11+y*4)*Math.sin(y*16-x*8)*.013+Math.sin(y*28+z*19)*.007;
      return Math.max(d+surface,-y);
    }
    const triangles=[],step=.077,nx=18,ny=28,nz=11,samples=[];
    const idx=(x,y,z)=>x+nx*(y+ny*z);
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const v=[-.64+x*step,-.08+y*step,-.365+z*step];
      samples.push({v,d:field(...v)});
    }
    const cube=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
    const tetra=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]];
    const between=(a,b)=>a.v.map((v,i)=>v+(b.v[i]-v)*a.d/(a.d-b.d));
    const tones=Array.from({length:20},(_,i)=>{const v=.39+i*.042;return [v,v*.994,v*.968];});
    function patch(a,b,c,d=c) {
      const center=a.map((v,i)=>(v+b[i]+c[i]+d[i])*.25),normal=[0,0,0];
      const pos=center.map((value,i)=>(value+[.64,.08,.365][i])/step);
      const grid=pos.map(Math.floor),frac=pos.map((v,i)=>v-grid[i]);
      for(const [dx,dy,dz] of cube){
        const [i,j,k]=[grid[0]+dx,grid[1]+dy,grid[2]+dz];
        const at=(x,y,z)=>samples[idx(Math.max(0,Math.min(nx-1,x)),Math.max(0,Math.min(ny-1,y)),Math.max(0,Math.min(nz-1,z)))].d;
        const weight=(dx?frac[0]:1-frac[0])*(dy?frac[1]:1-frac[1])*(dz?frac[2]:1-frac[2]);
        normal[0]+=(at(i+1,j,k)-at(i-1,j,k))*weight;
        normal[1]+=(at(i,j+1,k)-at(i,j-1,k))*weight;
        normal[2]+=(at(i,j,k+1)-at(i,j,k-1))*weight;
      }
      const light=(-normal[0]*.41+normal[1]*.65+normal[2]*.62)/(Math.hypot(...normal)||1);
      const tone=tones[Math.min(19,Math.max(0,Math.round(8+11*light)))];
      const uv=v=>[(v[0]+.62)/1.27,1-v[1]/2];
      triangles.push({vertices:[a,b,c,d],tone,uvs:[a,b,c,a,c,d].flatMap(uv)});
    }
    for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
      const corners=cube.map(([dx,dy,dz])=>samples[idx(x+dx,y+dy,z+dz)]);
      if(corners.every(v=>v.d>0)||corners.every(v=>v.d<=0))continue;
      for(const ids of tetra) {
        const inside=[],outside=[];
        for(const i of ids)(corners[i].d<=0?inside:outside).push(corners[i]);
        if(inside.length===2){
          const [a,b]=inside,[c,d]=outside;
          patch(between(a,c),between(a,d),between(b,d),between(b,c));
        }else if(inside.length===1 || outside.length===1) {
          const single=inside.length===1?inside[0]:outside[0],rest=inside.length===1?outside:inside;
          patch(...rest.map(v=>between(single,v)));
        }
      }
    }
    return triangles;
  }
  function scholarStone(f,far,width,seed) {
    const center=far*.57,spread=Math.min(1,width/2.2),material=scholarSurface();
    limestoneMesh ||=makeLimestone();
    const angle=(seed%71-35)*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
    for(const face of limestoneMesh){
      const vertices=face.vertices.map(([x,y,z])=>[(x*cs+z*sn)*spread,y+.56,center-x*sn+z*cs]);
      f.quad(...vertices,face.tone,material,{uvs:face.uvs});
    }
    f.box(-.045,.49,center,.91,.065,.49,wood);f.box(-.045,.555,center,.77,.045,.39,edge);
  }
  function garden(f,width,style,seed,depth) {
    const far=-depth,lo=.49,hi=2.77;
    f.panel(0,lo,far,width,hi-lo,white,plaster());
    for(const s of [-1,1]){
      const u=s*width/2;
      f.quad([u,lo,0],[u,lo,far],[u,hi,far],[u,hi,0],[.55,.57,.509]);
    }
    f.quad([-width/2,hi,0],[width/2,hi,0],[width/2,hi,far],[-width/2,hi,far],[.44,.464,.405]);
    f.quad([-width/2,lo,far],[width/2,lo,far],[width/2,lo,0],[-width/2,lo,0],white,gravel());
    const rng=random(seed+120);
    for(let i=0;i<9;i++){
      const u=(rng()-.5)*width*.85,d=far*(.15+rng()*.73),w=.045+rng()*.11,h=.016+rng()*.045,y=lo+.003;
      f.quad([u-w,y,d],[u-w*.25,y,d+w*.6],[u+w,y,d+w*.08],[u+w*.20,y,d-w*.5],[.44,.443,.382]);
      f.quad([u-w,y,d],[u-w*.25,y,d+w*.6],[u+w*.43,y+h,d+w*.02],[u,y+h,d-w*.24],[.57,.579,.509]);
      f.quad([u+w*.43,y+h,d+w*.02],[u+w*.20,y,d-w*.5],[u-w,y,d],[u,y+h,d-w*.24],[.65,.651,.574]);
    }
    if(style==="bamboo")bamboo(f,seed,width,far);else scholarStone(f,far,width,seed);
    // Natural light meets the hardwood reveal and polished stone sill.
    for(const s of [-1,1])f.box(s*width/2,lo-.07,.039,.073,hi-lo+.16,.14,wood);
    f.box(0,lo-.11,.027,width+.19,.115,.26,pale);
    f.box(0,hi-.025,.044,width+.12,.074,.15,wood);
    const upper=hi-.34;
    f.box(0,upper,.021,width,.032,.065,edge);
    const count=Math.ceil(width/.23);
    for(let i=1;i<count;i++)f.box(width*(i/count-.5),upper+.031,.02,.025,hi-upper-.055,.054,wood);
  }
  function lattice(f,w) {
    const bottom=.79,h=1.48,width=Math.min(w,1.48);
    f.box(0,bottom,.062,width,h,.075,wood);
    f.panel(0,bottom+.045,.105,width-.11,h-.092,[.80,.79,.676],plaster());
    for(const sign of [-1,1]) {
      f.box(sign*width*.34,bottom,.119,.025,h,.028,edge);
      f.box(0,bottom+h*(.5+sign*.33),.119,width,.025,.028,edge);
      f.box(sign*width*.25,bottom+h*.17,.122,.021,h*.66,.031,wood);
    }
  }
  function beam(p,r,alongX,x,z,index) {
    const span=alongX?r.bounds.front-r.bounds.back:r.bounds.right-r.bounds.left,h=r.ceiling;
    p.box(x,h-.20,z,alongX?.11:span,.14,alongX?span:.11,wood);
    if(index%3!==1)return;
    p.box(x,h-.37,z,.034,.17,.034,bronze);
    p.box(x,h-.69,z,.245,.32,.245,[.805,.751,.566]);
    for(const s of [-1,1])for(const t of [-1,1])p.box(x+s*.122,h-.70,z+t*.122,.018,.34,.018,wood);
    for(const y of [h-.71,h-.39])p.box(x,y,z,.285,.031,.285,edge);
  }
  return {door,frame,poster,garden,lattice,beam,nameBoard};
};
