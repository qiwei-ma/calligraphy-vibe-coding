"use strict";

// All anchors refer to the photographed, unfolded object. Coordinates are
// measured on the full-resolution panorama, x=0 at the trailing (left) end.
// A documented body is a ruler for the larger photograph, not its total length.
window.MuseumScrollScale = (() => {
  const body = (cm, left, right, note, source) => ({cm, left, right, note, source});
  const measured = (width, height) => ({width, height, note:"展图对应该书写本幅，采用馆藏登记长、高。"});
  const registrations = {
    "hanshan-pang": [{
      ...body(213.8, 1554, 7209, "由黄庭坚书写纸两端接绫处定标。引首53.7、正文213.8、拖尾80.4、三段隔水14.2、14.4、14.3厘米。"),
      // The photographed colophon stops before the end of the catalogued tail.
      // Complete the known span with an explicitly unphotographed area.
      sectionsCm:[14.2, 53.7, 14.4, 213.8, 14.3, 80.4],
      missing:"卷尾未摄部分，长度依各段登记尺寸与已摄卷面推算。"
    }],
    "huaisu-zixutie": [body(773.7, 4816, 25857, "由褐色书写纸两端与隔水的接缝定标。馆方本幅长773.7厘米，拖尾另长149.3厘米。")],
    "sun-shupu": [body(900.8, 267, 26867, "由孙过庭书写本幅左右接绫处定标，馆方著录本幅长900.8厘米。")],
    "su-qianchibi": [body(258, 2769, 10891, "按经文徵明补首的书写本幅两端纸缝定标，馆方著录本幅长258厘米。")],
    "huang-tingjian-libai-shi": [body(404.2, 2866, 11145, "由现存正文左右纸缝定标。本幅长404.2厘米，散佚的卷前文字没有计入。")],
    "lanting-dingwu": [body(66.9, 13970, 15872, "以黑底兰亭拓文两端定标。馆方登记拓本本幅长66.9厘米，拖尾另录为两段。")],
    "dong-songmasters": [body(165, 577, 6770, "以临书本幅两端纸缝定标。馆方本幅长165厘米，两端隔水各10.4厘米。")],
    "pingan-heru-fengju": [{
      ...body(46.8, 3439, 4767, "以硬黄纸上三封尺牍的本幅接缝定标。本幅46.8厘米，拖尾两段及六段隔水分别著录。"),
      sectionsCm:[46.8, 8.4, 8.7, 9, 60.4, 12.9, 4.5, 60.8, 9.3],
      missing:"卷尾未摄部分，长度依著录各段与已摄卷面推算。"
    }],
    // Existing, previously calibrated body photographs registered to these
    // panoramas by matching ink strokes and seals. Endpoints are projections
    // of both edges of the calibrated body onto the panorama.
    "wang-xizhi-yuanhuantie": [body(21.5, 3376, 3991, "以已定标的《远宦帖》尺牍本幅配准同卷，书写纸长21.5厘米。")],
    "dan-ba": [body(563, 11571, 41167, "以已定标的篆额、正文及卷末署日本幅配准。故宫登记本幅长563厘米。", "https://www.dpm.org.cn/subject_zhaomengfu/achievement/245800.html")],
    "lanting-shenlong": [body(69.9, 1, 3366, "以神龙本书写本幅的纸边配准，馆方登记本幅长69.9厘米。")],
    "jizhi": [body(77, 5491, 6619, "以祭稿本幅的笔迹、印记配准装裱卷影像，馆方登记本幅长77厘米。")],
    "shusu": [body(270.8, 5538, 12878, "按已定标的蜀素左右接缝配准，本幅长270.8厘米。")],
    "songfeng": [body(219.2, 10155, 15698, "以已定标书写本幅的笔迹配准18幅摄影，左右纸边间长219.2厘米。")],
    "boyuan": [body(17.2, 5240, 5545, "由王珣五行尺牍与本幅印记配准卷面，登记尺牍本幅长17.2厘米。")],
    "mengzhao": [body(57.4, 1113, 4673, "以已定标的墨迹本幅纸缝、笔迹配准，登记本幅长57.4厘米。")],
    "wang-xianzhi-zhongqiu": [body(11.9, 4379, 4601, "以三行书写纸的边界配准卷面，登记本幅长11.9厘米。")],
    "huang-tingjian-zhushangzuo": [body(729.5, 557, 3793, "以已定标的书写本幅配准卷影，登记本幅长729.5厘米。")],
    "hanshi": [measured(1.995, .342)],
    "zhu": [measured(4.411, .245)],
    // Mounted height is documented; the image contains a thin background
    // border, so use the paper's measured span inside the image, not its edge.
    "shi-gu-wen": [
      {heightCm:45.1, heightPx:1560, note:"以本卷照片中装裱上下缘定标。大都会著录两卷装裱高均45.1厘米，卷一本幅长653.4厘米。"},
      {heightCm:45.1, heightPx:1560, note:"以本卷照片中装裱上下缘定标。大都会著录两卷装裱高均45.1厘米，卷二本幅长674.7厘米。"}
    ],
    "miao-yan": [{heightCm:36.2, heightPx:856, note:"以卷面中部装裱上下缘定标。普林斯顿登记装裱高36.2厘米，正文长364.5厘米，题跋长206.7厘米。"}],
    "zhang-xu-gushi-sitie-detail": [body(195.2, 181, 3636, "以五色笺书写部分的两端估算。出版图录尺寸195.2×29.5厘米，照片有纸边，仅展四首正文。", "https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/3ad3ea6b-4da2-4870-b195-db6ab0cecde3.pkg/pdf.pdf")],
    "lu-ji-pingfu": [{displayHeight:.237, note:"故宫登记书写纸纵23.7、横20.6厘米。此照纸面边界待核，暂以23.7厘米的展示高度保留照片比例。"}]
  };

  function get(id, index=0) {
    const roll=window.MuseumScrollEditions?.[id]?.rolls[index];
    if (!roll) return null;
    const r=registrations[id]?.[index];
    if (!r) throw new Error("缺少卷面尺幅记录 "+id+" #"+index);
    const aspect=roll.width/roll.height;
    const source=r.source || roll.source;
    let imageWidth, imageHeight, width, status;
    if (r.width) {
      imageWidth=width=r.width;
      imageHeight=r.height;
      status="measured";
    } else {
      const metrePerPixel=r.cm ? r.cm/100/(r.right-r.left) :
        r.heightCm ? r.heightCm/100/r.heightPx : r.displayHeight/roll.height;
      imageWidth=roll.width*metrePerPixel;
      imageHeight=imageWidth/aspect;
      width=r.sectionsCm ? Math.max(imageWidth,r.sectionsCm.reduce((sum,cm)=>sum+cm,0)/100) : imageWidth;
      status=r.displayHeight?"display":"estimated";
    }
    const imageOffset=width-imageWidth;
    const label=status==="measured" ? "本幅长 "+Number((100*width).toFixed(1))+" 厘米 · 原寸" :
      status==="display" ? "影像展长 "+width.toFixed(2)+" 米 · 尺幅待核" :
      (r.sectionsCm?"著录各段合长 ":"卷面展长约 ")+width.toFixed(2)+" 米";
    // The total length may be documented even when individual image positions are inferred.
    const lengthStatus = r.sectionsCm ? "documented" : status==="display" ? "unknown" : status;
    return {width,height:imageHeight,imageWidth,imageHeight,imageOffset,status,lengthStatus,label,
      basis:r.note+(imageOffset>.001?" "+r.missing:""),source,missing:imageOffset>.001?r.missing:""};
  }
  function getAll(id) {
    return (window.MuseumScrollEditions?.[id]?.rolls || []).map((_,i)=>get(id,i));
  }
  // These bounds are in metres measured from the left end of the actual
  // exhibit. Tiles use shared boundaries, so a camera move cannot change
  // size, reorder the writing, or reveal a new frame.
  function tileBounds(id, index=0) {
    const roll=window.MuseumScrollEditions?.[id]?.rolls[index];
    if (!roll) return [];
    const {imageWidth,imageHeight,imageOffset}=get(id,index);
    const tiles=roll.tiles.length ? roll.tiles : [{local:roll.overview,x:0,width:roll.width}];
    return tiles.map(tile=>({
      local:tile.local, left:imageOffset+tile.x*imageWidth/roll.width,
      width:tile.width*imageWidth/roll.width, height:imageHeight
    }));
  }
  return {get,getAll,tileBounds};
})();
