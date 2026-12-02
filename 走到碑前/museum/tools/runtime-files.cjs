"use strict";
// Print relative, checked paths. The reader uses local photographs, source PDFs,
// album pages and tiled scrolls in addition to the WebGL texture packs.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const base = path.resolve(__dirname,"../..");
const files = new Set();
const core = process.argv.includes("--core");
function add(name) {
  const normal = path.posix.normalize(name.normalize("NFC"));
  if (core && normal.startsWith("馆藏图档/原始档/")) return;
  if (path.isAbsolute(normal) || normal.startsWith("../") || !fs.statSync(path.join(base,normal)).isFile()) {
    throw new Error("运行文件缺失或路径无效 "+name);
  }
  files.add(normal);
}
function scanMetadata(value) {
  if (Array.isArray(value)) value.forEach(scanMetadata);
  else if (value && typeof value==="object") Object.values(value).forEach(scanMetadata);
  else if (typeof value==="string" && value.startsWith("馆藏图档/")) add(value);
}
const read = name => fs.readFileSync(path.join(base,name),"utf8");
const entry = "Walk_into_the_Calligraphy_Gallery.html";
const manifests = ["assets-index","reader-data","scroll-editions","editions"];
const context=vm.createContext({});
context.window=context;
for(const name of manifests) vm.runInContext(read("museum/"+name+".js"),context);
const html=read(entry);
const from=html.indexOf("const commons ="), to=html.indexOf("const viewCanvas =");
if(from<0 || to<=from) throw Error("找不到展品清单");
vm.runInContext(html.slice(from,to)+"\nthis.catalogueWorks=exhibits",context);
for(const table of [context.MuseumReaderData,context.MuseumScrollEditions,context.MuseumEditions,
                    context.catalogueWorks.map(w=>w.archive)]) scanMetadata(table);
for(const [key,meta] of Object.entries(context.MuseumAssetIndex)){
  add("museum/assets/"+key+".js");
  if(meta.preview)add("museum/assets/"+key+"-preview.js");
  meta.tiles?.forEach((_,i)=>add("museum/assets/"+key+"-detail-"+i+".js"));
}
for(const name of [entry,"策展与实施手册.html","馆藏影像核对.html"]){
  add(name);
  for(const match of read(name).matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)){
    const href=match[1].split(/[?#]/,1)[0];
    if(href && !/^[a-z][a-z\d+.-]*:|^\/\//i.test(href)) add(decodeURIComponent(href));
  }
}
for(const name of fs.readdirSync(path.join(base,"museum/plates"))) {
  if(!name.startsWith("."))add("museum/plates/"+name);
}
add("离线使用说明.txt");
for(const name of ["馆藏目录","图源清单"])add("馆藏图档/"+name+".csv");
console.log(JSON.stringify([...files].sort(),null,2));
