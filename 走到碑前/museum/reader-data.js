"use strict";

window.MuseumReaderData = (() => {
  // Preserve each PDF's own sequence. Catalogue sheets following the last image are available in the source file.
  const pdfRecords = {
  "wu-rang-zhi-five": ["馆藏图档/原始档/吴让之《篆书五言联》_wu-rang-zhi-five_01.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/31465?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 3, 1, {}],
  "zhang": ["馆藏图档/原始档/张猛龙碑_馆藏影像.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/27035?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 8, 3, {"1": "馆方分幅 1", "2": "馆方分幅 2", "3": "馆方分幅 3"}],
  "xu-san-geng-seven": ["馆藏图档/原始档/徐三庚《篆书七言联》_xu-san-geng-seven_01.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/34812?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 4, 1, {}],
  "cuan": ["馆藏图档/原始档/爨宝子碑_馆藏影像.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/16062?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 6, 1, {}],
  "lang-ya-tai": ["馆藏图档/原始档/琅琊台刻石_lang-ya-tai_01.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/32039?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 4, 1, {}],
  "zhu": ["馆藏图档/原始档/祝允明草书诗帖_馆藏分段影像.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/2516?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 23, 18, {"1": "卷首《钟山》", "16": "卷末「枝山书」", "17": "卷端装裱", "18": "卷端装裱"}],
  "shen-ce": ["馆藏图档/原始档/神策军碑_shen-ce_01.pdf", "https://commons.wikimedia.org/wiki/File:唐_柳公权_神策军碑.pdf", "中国国家图书馆 · 存世上卷拓本 · Public Domain", 54, 54, {"1": "存世上册起首", "54": "存世上册末页"}],
  "yuan-an-bei": ["馆藏图档/原始档/袁安碑_yuan-an-bei_01.pdf", "https://digitalarchive.npm.gov.tw/Collection/Detail/34505?dep=P", "国立故宫博物院，台北 · CC BY 4.0", 4, 1, {}],
  "yan-ta": ["馆藏图档/原始档/雁塔圣教序_原件分段/打开原件.html", "https://commons.wikimedia.org/wiki/File:NDL1184056_雁塔聖教序.pdf", "日本国立国会图书馆 · 1941年拓本影印册 · Public Domain", 97, 97, {"1": "书衣与题签", "2": "前衬页", "3": "拓册起首", "95": "拓册末开", "96": "后衬页", "97": "封底"}]
  };
  const pdf = {};
  for (const [id, [file, source, credit, pages, count, labels]] of Object.entries(pdfRecords)) {
    const frames = Array.from({length:count}, (_, i) => {
      const page = i + 1, caption = "原档第 " + page + " 页" + (labels[page] ? " · " + labels[page] : "");
      return {local:"馆藏图档/原档分图/" + id + "/" + String(page).padStart(3, "0") + ".jpg", page, caption};
    });
    pdf[id] = {title:"原档图版", file, source, credit, pages, frames, start:id === "yan-ta" ? 2 : 0};
  }
  // The oversized scan opens from these local parts in a plain Git checkout and in the full ZIP.
  pdf["yan-ta"].fileParts = ["01.js", "02.js"].map(name =>
    pdf["yan-ta"].file.replace(/[^/]+$/, name));
  function shot(local, caption, key) { return {local:"馆藏图档/展览图/" + local + ".jpg", caption, key}; }
  const builtins = {
    shimen:[shot("石门颂_原石","刻面与石缝","cliff"),shot("石门颂_拓片","拓片","rubbing")],
    yan:[shot("颜勤礼碑_碑阳","原石碑阳","steleA"),shot("颜勤礼碑_碑阴","原石碑阴","steleB")],
    hanshi:[shot("寒食帖_本幅","手卷书写本幅","scrollBody")],
    yishan:[shot("峄山刻石_拓片甲","拓本甲幅","yishan-a"),shot("峄山刻石_拓片乙","拓本乙幅","yishan-b")],
    cuan:[shot("爨宝子碑_本幅","拓纸本幅","cuan-rubbing")],
    zhang:[shot("张猛龙碑_碑阳","碑阳拓本","zhang-rubbing")],
    zhu:[shot("祝允明草书诗帖_本幅","手卷本幅","zhu-scroll")]
  };
  // The mounting of this catalogue object determines whether its leaves turn.
  // Several views of a hanging scroll, stone or handscroll are not an album.
  const albums = new Set([
    "yan-ta","jiu-cheng","zhi-yong","xuan-shi-biao-daguan","hua-du","xuan-mi","shen-ce",
    "dao-yin","huang-fu","jian-ji-zhi","kong-miao","le-yi","luoshen-13","qing-jing",
    "yan-miao","zheng-wen","huairen-shengjiao","jiuhua","kuaixue","liu-yong-xingshu",
    "liuzhongshi","zhang-zhi-guanjuntie","wang-xizhi-shiqitie","suojing-yueyitie",
    "wang-shu-lin-shiqitie","xu-wei-qiuxing","zhao-mengfu-qianziwen","huaisu-xiaocao","huangxiang-jijiuzhang"
  ]);
  return {pdf, builtins, albums};
})();
