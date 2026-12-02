"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {test} = require("node:test");
const base=path.resolve(__dirname,"..");
const read=name=>fs.readFileSync(path.join(base,name),"utf8");
const ctx=vm.createContext({});ctx.window=ctx;
for(const f of ["catalog","coverage","reader-data","editions","scroll-editions","scroll-scale","collection"]){
  vm.runInContext(read("museum/"+f+".js"),ctx);
}
const html=read("Walk_into_the_Calligraphy_Gallery.html");
vm.runInContext(html.slice(html.indexOf("const commons ="),html.indexOf("const viewCanvas ="))+
  "\nthis.records=MuseumCollection(exhibits,MuseumCatalog.notes);",ctx);
test("every displayed work records medium, dimensions status, coverage and source independently",()=>{
  assert.equal(ctx.records.size,100);
  for(const r of ctx.records.values()){
    assert.ok(["screen","scroll","paper","stone"].includes(r.displayMedium),r.id);
    assert.ok(["unknown","estimated","measured","documented"].includes(r.scaleStatus),r.id);
    assert.ok(r.coverage.scene && r.sizeLabel && r.source,r.id);
    if(r.displayMedium==="screen")assert.equal(r.scaleStatus,"unknown",r.id);
  }
  assert.equal(ctx.records.get("yan").measurements[0].height,2.68);
  assert.equal(ctx.records.get("shimen").scaleStatus,"estimated");
  const huang=ctx.records.get("hanshan-pang");
  assert.equal(huang.displayMedium,"scroll");
  assert.equal(huang.scaleStatus,"documented");
  assert.equal(huang.rollScales[0].status,"estimated");
  assert.ok(Math.abs(huang.rollScales[0].width-3.908)<.001);
  assert.ok(huang.rollScales[0].imageOffset>.25);
  assert.equal(ctx.records.get("lu-ji-pingfu").displayMedium,"scroll");
  assert.equal(ctx.records.get("lu-ji-pingfu").scaleStatus,"unknown");
});
