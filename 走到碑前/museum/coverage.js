"use strict";

// Scope refers to the photographed object at the primary display. A photo count
// describes the available views, never the number of original leaves or poems.
window.MuseumCoverage = (() => {
  const entries = {
    yishan: ["两纸并陈","重刻《峄山刻石》的甲、乙两张拓纸。"],
    shimen: ["刻面与拓片","现存刻面摄影及对照拓片，岩面体积依照片估算。"],
    yan: ["碑阳与碑阴","可绕看碑阳、碑阴两面摄影；模型侧面呈现厚度，未录侧面文字。"],
    cuan: ["拓纸本幅","一张《爨宝子碑》墨拓本幅。"],
    zhang: ["碑阳拓本","展示碑阳拓片，碑阴另计。"],
    hanshi: ["手卷本幅","苏轼两首寒食诗与黄庭坚题跋所在的展读段。"],
    zhu: ["手卷本幅","祝允明自作九首七律，从《钟山》到「枝山书」款。"],
    "shi-gu-wen": ["手卷分幅","大都会馆藏的十段石鼓文拓本装成两卷，展位呈现其中一幅。"],
    "san-shi-pan": ["铭文拓影","《神州大观》所刊铭文旧拓，原器另藏。"],
    "tai-shan-ke-shi": ["存字局部","仅有存字旧影，353 × 572 像素；与所引故宫藏品的对应关系待核。"],
    "yuan-an-bei": ["拓纸本幅","整张袁安碑拓片，图上可见纸边、缺口和馆方色卡。"],
    "lang-ya-tai": ["拓纸本幅","《琅琊台刻石》传世刻文的拓纸本幅。"],
    "meng-ying-shi-ba-ti": ["拓纸本幅","所藏《十八体书碑》拓纸本幅。"],
    "wu-chang-shuo-lin-shi-gu": ["书写本幅","吴昌硕节临石鼓文的立轴书心。"],
    "zhao-zhi-qian-five": ["成对两轴","五言联两轴的装裱全幅，并列观看。"],
    "bi-luo-bei": ["单幅拓影","本张拓片可见纸面及残缺，未据此恢复原碑形体。"],
    "mao-gong-ding": ["铭文拓影","两块弧形拓印拼成器内铭文图，原器及另藏横披另计。"],
    "tian-fa-shen-chen": ["拓片分幅","《天发神谶碑》分件拓影，三张分别阅览。"],
    "wu-rang-zhi-five": ["成对两轴","两轴书心分别定标，并列陈列。"],
    "wu-rang-zhi-nan-shan": ["四轴一组","四轴书心依次并列，各轴间保留陈列缝。"],
    "xu-san-geng-seven": ["成对两轴","七言联上下联两轴书心。"],
    "li-cao-quan": ["碑阳拓本","碑阳拓纸，裁去扫描底板和色卡。"],
    "li-li-qi": ["拓面选幅","此幅包含碑阳与左侧拓文，其他碑面另计。"],
    "li-shi-chen": ["碑阳拓本","展位定标的是碑阳拓纸。"],
    "li-yi-ying": ["拓纸本幅","墨拓本幅，裁去扫描底板和色卡。"],
    "li-xi-xia": ["拓面选幅","正幅校本；馆方还分开著录碑侧瑞兽等影像。"],
    "li-he-shao-ji": ["书写本幅","何绍基所书横披的书写本幅。"],
    "li-kong-zhou": ["碑阳拓本","碑阳拓本第一幅。"],
    "li-yu-yue": ["书写本幅","俞樾临《西狭颂》的立轴书心。"],
    "li-zheng-fu": ["书写本幅","郑簠书朱熹《卜居》中堂的书心。"],
    "li-gui-fu": ["成对两轴","成对书心并列，宽度分别计量。"],
    "li-heng-fang": ["拓面选幅","定标的是碑文拓本本幅二。碑额和碑阴另计。"],
    "li-hua-shan": ["单幅拓影","馆藏西岳华山庙碑的一张拓片。"],
    "li-jin-nong": ["范围待核","《相鹤经》立轴照片可辨署款；影像边界与馆方实物尺幅仍待对齐。"],
    "li-shi-tai": ["现场摄影","四张实景照片记录石台与碑身；各面的文字未逐行收全。"],
    "li-yi-bing-shou": ["成对两轴","照片内可见上下联；合图未按单轴宽度定标。"],
    "yan-ta": ["册中选开","展位选正文起首双开，原档收有后续扫描。"],
    "duo-bao": ["单幅拓影","馆藏墨拓单幅，可见装裱与色卡。"],
    "jiu-cheng": ["册中选开","定标宋拓册第四开双页，含装裱。"],
    "zhi-yong": ["册中选叶","定标墨拓册第二开右叶。"],
    "xuan-shi-biao-daguan": ["册中选开","展位是《大观帖》中载《宣示表》起首的一开；全文跨第五、第六开，止于「故不自拜表」。"],
    "hua-du": ["册中选开","定标宋拓册第二开双页，含装裱。"],
    "xuan-mi": ["册中选叶","定标小楷拓本第二开右叶。"],
    "miao-yan": ["手卷分幅","展位是赵孟頫《湖州妙严寺记》的卷首分图；书写本幅和卷后题跋分别著录。"],
    "shen-ce": ["册中选叶","展位选存世上册正文起首；原档收上册扫描。"],
    "dan-ba": ["手卷本幅","从篆额、正文至卷末署日，另纸题跋与右端隔水另计。"],
    "dao-yin": ["册中选开","定标明拓册第三开双页，含装裱。"],
    "huang-fu": ["册中选叶","定标拓册第三开右叶。"],
    "jian-ji-zhi": ["册中选叶","定标拓册第一开右叶。"],
    "kong-miao": ["册中选开","定标宋拓册第三开双页，含装裱。"],
    "le-yi": ["册中选叶","定标宋拓册第三开右叶。"],
    "luoshen-13": ["册中选叶","定标宋拓册第十六开右叶。"],
    "qing-jing": ["册中选开","定标书画册第一开双页，含装裱。"],
    "shi-ping": ["拓纸本幅","拓本含造像题记全文，另纸题跋与装裱另计。"],
    "yan-miao": ["册中选开","定标墨拓册第四开双页，含装裱。"],
    "yuan-ju": ["拓纸本幅","墓志拓本保留整张文字面。"],
    "zheng-wen": ["册中选叶","定标碑拓册第四开左叶。"],
    "zui-weng": ["书写本幅","本次展出馆方登记的书写本幅，裁去装裱与色标。"],
    "huairen-shengjiao": ["正文起首一开","选展拓册正文起首一开。右叶见篇题和怀仁集字署款，左叶从“盖闻二仪”起；前两开为佛像，后续图版可接读碑文。"],
    "lanting-shenlong": ["手卷本幅","所展为神龙本摹写纸本，后配装裱另计。"],
    "lanting-dingwu": ["卷首选段","宋拓定武本卷首局部，含题签。"],
    jizhi: ["手卷本幅","颜真卿祭稿书写本幅；鲜于枢等人卷后题跋另计。"],
    boyuan: ["尺牍本幅","王珣五行尺牍，乾隆引首、后加题跋另计。"],
    jiuhua: ["清刻拓本正文","《三希堂法帖》第五册所收《韭花帖》，此开可读全札。右叶“昼寝乍兴”起，左叶末署“七月十一日凝式状”。同册还收有其他书家作品与题跋。"],
    mengzhao: ["书写本幅","传柳公权书写纸本，两侧纸缝界定本幅。"],
    zhanghan: ["书写本幅","所示书写纸保留边缘残印，图边与登记尺幅尚有差异。"],
    shusu: ["手卷本幅","绫本两端以装池接缝为界，保留本幅所见跋署与鉴藏印。"],
    songfeng: ["手卷本幅","书写本幅全景，含鉴藏印，影像裁边与登记尺幅略异。"],
    tumu: ["尺牍本幅","《宋十二名家法书》册第一幅，李建中的一通尺牍。"],
    "he-shaoji-couplet": ["单轴选展","有定标的是右轴，阅览中可看两轴合照及左右分幅。"],
    kuaixue: ["尺牍本幅","右开尺牍书写本幅，后配页与另纸题跋另计。"],
    "wangduo-qingliang": ["书写本幅","立轴书心，裁去装裱与黑边。"],
    "wuju-letter": ["尺牍半开","定标的是尺牍右半开；完整尺牍须合看左开。"],
    zhengzuo: ["拓纸本幅","一幅《争座位帖》墨拓本幅，依拓纸定标。"],
    "dong-songmasters": ["手卷选段","董其昌临宋四家，展位是临苏轼的一段。"],
    "hanshan-pang": ["手卷选段","黄庭坚大字行书的一处分段图。"],
    "liu-yong-xingshu": ["册中选页","选看《望湖楼醉书五绝》和《望海楼晚景》，册后另有题跋。"],
    liuzhongshi: ["书札本幅","展屏显示纸本书札的完整本幅及边绫，可以从“近闻刘中使至瀛州”读到“足慰也”。全册另有题签、题跋及附页。"],
    "pingan-heru-fengju": ["手卷分幅","三通信札属于一件合卷；展位是其中一张分幅。"],
    "su-qianchibi": ["卷首补书","展位的卷首三十六字为文徵明所补，苏轼书写部分在后续图版。"],
    "huaisu-zixutie": ["卷首选段","卷首自「怀素家长沙」起，见右隔水及朱印。"],
    "zhang-xu-gushi-sitie-detail": ["四首正文","传张旭书《古诗四帖》。以六段旧影读四首正文，原有低清局部另存，后人题跋另计。"],
    "wang-xianzhi-zhongqiu": ["书写本幅","现存传世临本的书写纸，后人装裱、题签、赏跋另计。"],
    "zhang-zhi-guanjuntie": ["刻帖选页","展页见汉张芝书题及「知汝殊愁」等正文。"],
    "wang-xizhi-shiqitie": ["册中选页","展位取《旧拓十七帖》正文开首；其余尺牍与曹溶题跋分列。"],
    "huang-tingjian-zhushangzuo": ["手卷本幅","《诸上座帖》书写本幅，左侧后跋及隔水另计。"],
    "sun-shupu": ["手卷选段","《书谱》卷中分幅，展屏保留所摄局部。"],
    "lu-ji-pingfu": ["范围待核","传世《平复帖》影像边界与登记纸本尺寸尚未完全对齐。"],
    "dong-qichang-caoshi": ["书写本幅","草书诗轴书心，装裱另计。"],
    "suojing-yueyitie": ["册中选开","《墨妙帖》所收《月仪帖》的开篇双页。"],
    "tu-long-shanjushi": ["书写本幅","立轴书心，装裱另计。"],
    "wang-duo-caozhongtang": ["书写本幅","墨迹立轴书心，装裱及色卡另计。"],
    "wang-shu-lin-shiqitie": ["册中选叶","《积书岩》收录的王澍临本右页。"],
    "wang-xizhi-yuanhuantie": ["尺牍本幅","双钩廓填本书写纸，左右装裱另计。"],
    "xianyu-qi-jue": ["书写本幅","七言绝句两首所在的整张书写纸。"],
    "xu-wei-qiuxing": ["册中选叶","《秋兴八首》册正文第一幅原纸。"],
    "zhao-mengfu-qianziwen": ["册中选叶","《行草千字文》正文第一幅原纸。"],
    "huaisu-xiaocao": ["小草千文正文起首","《经训堂法帖》第二册所收怀素小草千文。展屏由“天地玄黄”起，馆方图版第24至32图可接读本帖，第32图另见纪年款。"],
    "huang-tingjian-libai-shi": ["残卷选段","展图为现存卷首数行。馆方著录原卷缺前八十字。"],
    "huangxiang-jijiuzhang": ["章草刻帖正文起首","《垂裕阁法帖》第一册选开。右叶仍为前帖，左叶从“吴皇象书”及“急就奇觚与众异”起。第15至31图可接读本帖，正文止于“长乐无极老复丁”。"]
  };
  function get(item) {
    const [originalLabel, originalScene] = entries[item.id];
    const edition=window.MuseumEditions?.[item.id], pdf=window.MuseumReaderData?.pdf?.[item.id];
    const rolls=window.MuseumScrollEditions?.[item.id]?.rolls;
    const [label, scene]=edition?.exhibit || [originalLabel, originalScene];
    if(rolls?.length) {
      const reading=rolls.length>1 ? "两卷分陈，沿案从右向左走读" : "沿案从右向左走读，可就地俯看";
      return {label:rolls.length>1?"双卷分陈":"手卷平展",scene:rolls.map(roll=>roll.scope).join(" "),reading};
    }
    if(!window.MuseumReaderData?.albums?.has(item.id)) {
      const count=(item.archive?.shots || window.MuseumReaderData?.builtins[item.id])?.length || 0;
      const reading=edition?.kind==="study"?"合照与左右分幅细读":
        edition || pdf || count>1 ? "本幅与影像资料" : "本幅细读";
      return {label,scene,reading};
    }
    const reading=[];
    if(edition?.frames.length) reading.push(edition.title+" "+edition.frames.length+" 幅");
    if(pdf?.frames.length) reading.push("原档图版 "+pdf.frames.length+" 幅");
    const shots=(item.archive?.shots || window.MuseumReaderData?.builtins[item.id])?.length;
    if(shots) reading.push("展位及资料图 "+shots+" 幅");
    return {label,scene,reading:reading.join(" · ")};
  }
  return {get};
})();
