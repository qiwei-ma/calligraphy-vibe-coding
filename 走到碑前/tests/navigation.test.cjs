"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const env=vm.createContext({URL,URLSearchParams});
env.window=env;
for(const module of ["catalog","navigation"]) {
  vm.runInContext(readFileSync(path.join(__dirname,"../museum/"+module+".js"),"utf8"),env);
}
const nav=env.MuseumNavigation;
test("historic cursors, visited stops, and placements migrate by identity",()=>{
  const all=env.MuseumCatalog.shows;
  for(const show of all) {
    const ids=new Set(show.stops.map(stop=>stop.id));
    assert.equal(ids.size,show.stops.length);
    for(const stop of show.stops) {
      if(stop.optional) assert.ok(ids.has(stop.after));
      assert.equal(nav.stopFromSave(2,show.id,stop.id),stop.id);
    }
  }
  assert.equal(nav.stopFromSave(1,"tang",0),"stele-front");
  assert.equal(nav.stopFromSave(1,"huang-solo",3),"hanshan-pang");
  const revised=[{id:"new"},{id:"stele-back"},{id:"stele-front"}];
  assert.equal(revised.findIndex(s=>s.id===nav.stopFromSave(1,"tang",1)),1);
  assert.equal(revised.findIndex(s=>s.id===nav.stopFromSave(2,"tang","retired")),-1);
  assert.equal(nav.placementFromSave(1,"tang","tang.0.0.yan"),"tang.stele-front.yan");
  assert.equal(nav.placementFromSave(1,"tang","tang.wall.yan"),"tang.wall.yan");
});
test("links retain stable destinations and normalized photographic coordinates",()=>{
  for(const hash of ["#work=yan","#read=hanshan-pang","#show=tang&stop=stele-back","#show=huang-solo&place=huang-solo.hanshan-pang.hanshan-pang&work=hanshan-pang&read=hanshan-pang&roll=2&u=0"]) {
    assert.equal(nav.serialize(nav.parse(hash)),hash);
  }
  assert.equal(nav.serialize(nav.parse("#u=Infinity&roll=-3&show=hall")),"#show=hall");
});
test("desk focus follows sightline, distinct rolls and unphotographed silk margins",()=>{
  const mount={fixed:true,x:10,z:0,y:1,caseDepth:.8,rolls:[
    {length:2,offset:1.2,scale:{imageWidth:1.5,imageOffset:.25}},
    {length:2,offset:-1.2,scale:{imageWidth:1.8,imageOffset:.1}}
  ]};
  const eye={x:11.2,z:0,y:2,pitch:-Math.PI/2,yaw:0};
  assert.equal(nav.paperFocus(mount,eye).u,.5);
  // Facing left from the near aisle intersects the paper 0.3m to the left.
  const angled={x:11.5,z:.6,y:1.65,pitch:Math.atan2(-.65,Math.hypot(.3,.6)),yaw:Math.atan2(.3,.6)};
  assert.equal(nav.paperFocus(mount,angled).u,.5);
  assert.equal(nav.paperFocus(mount,{...eye,x:13}).u,1);
  assert.equal(nav.paperFocus(mount,{...eye,x:8.8}).roll,2);
  assert.equal(nav.paperFocus(mount,{...eye,x:8.8}).u,.5);
});

test("shared HTTP links are portable; local ones include no filesystem path",()=>{
  const route={show:"song",work:"shusu",read:"shusu",u:0.75};
  const snap={pose:{x:1.234567,z:-4,yaw:0,pitch:-.6}};
  const online=nav.sharedPosition("https://example.org/museum/start.html?campaign=demo#foo",route,snap);
  assert.equal(online.online,true);
  const u=new URL(online.text);
  assert.equal(u.pathname,"/museum/start.html");assert.equal(u.search,"");
  assert.equal(nav.parse(u.hash).u,.75);assert.equal(nav.parse(u.hash).v,nav.layout);
  assert.equal(nav.parse("#page=3&roll=2&v=4").page,3);
  assert.deepEqual(Array.from(nav.parse(u.hash).p),[1.23457,-4,0,-.6]);
  const local=nav.sharedPosition("file:///private/my-name/museum.html",route,snap);
  assert.equal(local.online,false);assert.equal(local.text,u.hash);
});
