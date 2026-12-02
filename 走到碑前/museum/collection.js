"use strict";

// A catalogue entry identifies the photographed object/version. Placements only
// reference it; physical dimensions never come from a screen, case or thumbnail.
window.MuseumCollection = function makeCollection(exhibits, notes) {
  function measurements(work) {
    if(work.id==="shimen") return [{part:"岩面（估算）",width:2.05,height:2.61}];
    if(work.id==="yan") return [{part:"碑身及碑首",width:.92,height:2.68}];
    if(work.scroll) return [{part:"手卷本幅",width:work.scroll.length,height:work.scroll.depth}];
    if(work.panels) return work.panels.map((p,i)=>({part:work.panels.length===1?"拓本本幅":"拓纸 "+(i+1),width:p.width,height:p.height}));
    if(work.archive?.size) {
      const [width,height]=work.archive.size;
      return [{part:"本次展出范围",width,height}];
    }
    return [];
  }
  function lengthStatus(rolls) {
    for(const status of ["unknown","estimated","documented"]) {
      if(rolls.some(roll=>roll.lengthStatus===status))return status;
    }
    return "measured";
  }
  return new Map(exhibits.map(work=>{
    const detail=notes[work.id]||{},a=work.archive;
    const size=measurements(work),digital=!size.length;
    const roles=detail.roles || {};
    const roleLabel=Object.entries(roles).map(([role,name])=>role+" · "+name).join(" / ");
    const text=(detail.text || work.caption || "").replace(/。{2,}/g,"。");
    const rolls=window.MuseumScrollEditions?.[work.id]?.rolls;
    // A reviewed description supersedes earlier crop or attribution notes from the import.
    const scope=rolls?.length ? rolls.map(roll=>roll.scope).join(" ") :
      (detail.scope || detail.text || a?.scope || work.scale || "").replace(/。{2,}/g,"。");
    const lengths=window.MuseumScrollScale.getAll(work.id);
    const displayMedium=lengths.length?"scroll":digital?"screen":work.id==="yan" || work.id==="shimen"?"stone":"paper";
    const scaleStatus=lengths.length ? lengthStatus(lengths) : digital ? "unknown" : detail.scaleStatus || "measured";
    const coverage=MuseumCoverage.get(work);
    const object={
      id:work.id,title:work.title,period:work.era,script:work.script,roles,
      maker:roleLabel || work.author || ({hanshi:"苏轼",yan:"颜真卿",zhu:"祝允明"})[work.id] || "",version:detail.version || "",
      events:[["原作／原刻",detail.original],["摹写",detail.copy],["重刻",detail.recut],["拓印",detail.impression],["影像",detail.imageDate]].filter(pair=>pair[1]),
      displayMedium,scaleStatus,coverage,rollScales:lengths,measurements:size,
      text,scope,
      sizeLabel:lengths?.length ? lengths.map(s=>s.label).join(" ／ ") : digital ? "数字阅览屏 168 × 108 厘米 · 本件影像按原图比例展示，实物尺幅待核" : work.scale,
      source:detail.source || a?.source || work.credits[0]?.[1],archive:a
    };
    return [work.id,object];
  }));
};
