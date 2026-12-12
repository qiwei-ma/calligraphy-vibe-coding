"use strict";

// Normalize only the index and the query. Object titles and credits retain their catalogue spelling.
window.MuseumSearch = (() => {
  // Traditional/Simplified pairs for the collection and its finding aid, including common glyph variants.
  const variants = new Map(`
    並并 併并 侷局 係系 側侧 傢家 傳传 僅仅 儀仪 內内 兩两 冊册 別别 劉刘 吳吴 單单 嚮向 嚴严
    國国 圍围 圖图 埰采 堅坚 場场 塊块 塵尘 夢梦 奧奥 姪侄 孫孙 宮宫 寢寝 實实 寫写 寬宽 寶宝
    對对 峯峰 嶧峄 巖岩 師师 廟庙 張张 彆别 彿佛 後后 從从 復复 徵征 憶忆 懃勤 應应 懞蒙 懷怀
    捲卷 掃扫 採采 搨拓 據据 攝摄 敘叙 於于 時时 晉晋 晝昼 曆历 曏向 書书 會会 東东 栁柳 條条
    楊杨 極极 樂乐 樓楼 標标 樞枢 機机 橫横 檔档 檯台 櫃柜 權权 欵款 歐欧 歷历 殘残 涼凉 漢汉
    潛潜 為为 無无 爭争 爲为 牘牍 狀状 狹狭 獨独 獸兽 獻献 現现 瑯琅 畫画 異异 疊叠 發发 盤盘
    眞真 眾众 碩硕 祕秘 禮礼 積积 節节 範范 簽签 籤签 紀纪 約约 紙纸 細细 紹绍 終终 組组 絕绝
    絶绝 經经 綬绶 綾绫 緣缘 縫缝 總总 繞绕 繫系 繼继 續续 羣群 義义 聖圣 聞闻 聯联 脩修 脫脱
    膽胆 臨临 臺台 與与 興兴 舉举 舊旧 華华 葉叶 蓋盖 蔔卜 薦荐 藍蓝 蘇苏 蘓苏 蘭兰 處处 號号
    衆众 補补 裝装 複复 覈核 見见 覽览 觀观 計计 訓训 記记 詔诏 詢询 詩诗 誌志 誕诞 誼谊 論论
    諶谌 諸诸 謙谦 識识 譜谱 讀读 讓让 讖谶 資资 賢贤 賦赋 趙赵 跡迹 跼局 蹟迹 軍军 軸轴 軾轼
    載载 農农 這这 連连 週周 遊游 過过 遠远 選选 還还 邊边 鄭郑 鄰邻 釋释 鈎钩 鈐钤 鉤钩 銘铭
    錄录 録录 錶表 鍾钟 鐘钟 鐸铎 長长 門门 開开 間间 関关 閣阁 閱阅 閲阅 闆板 關关 陰阴 陳陈
    陸陆 陽阳 隨随 隸隶 雙双 靜静 韮韭 頁页 順顺 須须 頌颂 頭头 題题 額额 顏颜 顔颜 顯显 風风
    颱台 餘余 館馆 馮冯 體体 髮发 鬆松 鬚须 鮮鲜 鱸鲈 鶴鹤 麵面 黃黄 齊齐 齣出 龍龙 龐庞
  `.trim().split(/\s+/).map(pair => [...pair]));

  const aliases = {
    hanshi: ["黄州寒食诗帖", "黄州寒食帖"],
    jizhi: ["祭侄季明文稿", "祭侄稿"],
    "lanting-shenlong": ["兰亭集序", "兰亭叙", "兰亭集叙", "神龙兰亭"],
    "lanting-dingwu": ["兰亭序", "兰亭集序", "兰亭叙", "兰亭集叙", "定武兰亭序"],
    "zhang-xu-gushi-sitie-detail": ["古诗四首", "草书古诗四首"]
  };

  function normalize(text) {
    return Array.from(String(text).normalize("NFKC").toLowerCase(), char => variants.get(char) || char)
      .join("").replace(/[《》〈〉「」『』]/g, "");
  }

  function indexText(id, fields) {
    const indexed = normalize([...fields, ...(aliases[id] || [])].filter(Boolean).join(" "));
    return indexed.includes("苏轼") ? indexed + " 苏东坡" : indexed;
  }

  function terms(query) {
    return normalize(query).trim().split(/\s+/).filter(Boolean);
  }

  function matches(indexed, words) {
    return words.every(word => indexed.includes(word));
  }

  return {indexText, terms, matches};
})();
