// The packager extracts a verified archive to an empty temporary directory before this browser check.
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL,fileURLToPath}=require("node:url");
const {chromium}=require("playwright");

async function main(){
  const entry=path.resolve(process.argv[2]);
  const base=path.dirname(entry)+path.sep;
  const url=pathToFileURL(entry).href;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try {
    const context=await browser.newContext({offline:true,reducedMotion:"reduce",viewport:{width:1100,height:720}});
    const page=await context.newPage(), errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",request=>{
      const target=new URL(request.url());
      if(target.protocol==="http:" || target.protocol==="https:") errors.push("尝试联网 "+target.href);
      if(target.protocol==="file:" && !fileURLToPath(target).startsWith(base)) errors.push("引用压缩包外的文件 "+target.href);
    });
    page.on("requestfailed",request=>{
      if(request.url().startsWith("file:") && request.failure()?.errorText!=="net::ERR_ABORTED")
        errors.push((request.failure()?.errorText||"文件读取失败")+" "+request.url());
    });
    await page.goto(url);
    await page.waitForFunction(()=>museum.roomId==="hall" && MuseumAssets.stats().textures>0 && renderer.gl);
    await page.locator("#catalogue-toggle").click();
    await page.locator('button[data-show="song"]').click();
    await page.waitForFunction(()=>museum.roomId==="song");
    await page.locator("#quick-next").click();
    const before=await page.evaluate(()=>({x:camera.x,z:camera.z,work:selected.id,room:museum.roomId}));
    await page.reload();
    await page.waitForFunction(()=>museum.roomId==="song" && !walkPlan);
    const after=await page.evaluate(()=>({x:camera.x,z:camera.z,work:selected.id,room:museum.roomId}));
    assert.equal(after.work,before.work);assert.equal(after.room,before.room);
    assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<.1,"刷新后展位不符");
    await page.goto(url+"#read=hanshan-pang");
    await page.waitForFunction(()=>document.querySelector("#archive-viewer").open &&
      document.querySelector("#archive-roll-overview").naturalWidth>0);
    await page.locator("#archive-roll-detail").click();
    await page.locator("#archive-roll-end").click();
    await page.waitForFunction(()=>[...document.querySelectorAll("#archive-roll-tiles img")].some(img=>img.naturalWidth>0));
    await page.locator("#archive-viewer-close").click();
    await page.waitForFunction(()=>!document.querySelector("#archive-viewer").open);
    await page.goto(url+"#read=wu-rang-zhi-five");
    await page.waitForFunction(()=>document.querySelector("#archive-viewer").open &&
      document.querySelector("#archive-viewer-image").naturalWidth>0);
    const sources=await page.evaluate(async()=>{
      const present=await MuseumLibrary.originals();
      const link=document.querySelector("#archive-viewer-file");
      return {present, hidden:link.hidden, href:link.getAttribute("href")};
    });
    assert.equal(sources.hidden,!sources.present);
    if(sources.present){
      assert.ok(sources.href.includes(".pdf"));
      const file=fileURLToPath(new URL(sources.href,url));
      assert.ok(require("node:fs").statSync(file).isFile(),"原始 PDF 不在离线包内");
    }else assert.equal(sources.href,null);
    assert.deepEqual(errors,[]);
    console.log("解压副本通过断网 Chrome 验收：大厅、宋展下一站、刷新恢复、高清卷面与卷尾切片。");
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
