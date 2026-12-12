// Each stop references the original gallery IDs. Optional stops name their parent
// by its stable stop ID. A work can have several placements.
(() => {
  'use strict';

  function stop(id, title, works, note, action) {
    return { id, title, works: works.split(' '), note, action };
  }

  function branch(after, id, title, works, note, action) {
    return { ...stop(id, title, works, note, action), optional: true, after };
  }

  // In the stitched 13,933 px scan, plate PAE begins at x=9,250.
  // At x=10,170 the seals and small inscription separate the two hands.
  const chibiJoin = {label: '补书与苏书交接处', roll: 1, u: 10170 / 13933};

  const shows = [
    {
      id: 'timeline', group: '年代', title: '从金石到纸墨', style: 'timeline', minutes: 15,
      theme: '从一篇铸在铜器上的文字出发，走到清人重新书写的石鼓文。',
      space: '两条相接的年代廊，古铭与清人临书首尾呼应。', light: '暖灰地脚连续引路，石面侧光逐渐过渡为纸墙和案上的柔光。',
      next: ['qin-han', 'tang', 'song', 'qing'],
      stops: [
        stop('san-shi-pan', '周 · 铭文如何来到眼前', 'san-shi-pan shi-gu-wen', '先看散氏盘旧拓中密排的白字，再看石鼓拓文如何沿卷展开。沿长案从卷首走到卷尾，再回望散氏盘铭文的行列。', '沿案走读，转头对照'),
        stop('yishan', '秦 · 两张纸和一次重刻', 'yishan', '两幅拓纸同高，宽度稍异。沿第二幅找郑文宝题记，将秦代原刻、宋代重刻与眼前的拓纸分别读出。', '退看两幅，再靠近第二幅'),
        stop('shimen', '东汉 · 从岩面到拓片', 'shimen', '先把约二米六高的岩面收入视野，再挪到侧面看起伏。邻近拓片把这些痕迹留在平面上。', '斜走两步，回看拓片'),
        stop('xuan-shi-biao-daguan', '魏晋与北魏 · 一纸一墙', 'xuan-shi-biao-daguan lu-ji-pingfu boyuan zhang', '从宋拓所传的曹魏《宣示表》走向西晋草书和东晋短札，再抬头看北魏整幅碑阳拓片。观察纸边、行数和全幅高度。', '沿柜读三件，抬头退看碑阳'),
        stop('zhi-yong', '隋唐 · 从一叶到一碑', 'zhi-yong yan', '智永《真草千字文》展示一叶拓纸。抬头看颜勤礼碑，碑身连碑首高二米六八，由身体感受这两种“原寸”。', '先俯看，再拉开距离看碑首'),
        stop('jiuhua', '五代 · 杨凝式怎样进入清刻帖', 'jiuhua', '看清乾隆刻帖怎样传下五代杨凝式的短札。右叶从“昼寝乍兴”起，往左读到“凝式状”，比较字行之间宽窄不一的留白。', '先看两叶，再沿列读左叶落款'),
        stop('hanshi', '两宋 · 长卷与半开尺牍', 'hanshi wuju-letter', '沿苏轼的卷面从右向左找字势变化，再看黄庭坚跋。到南宋吴琚这里，眼前经过定标的只有尺牍右半开。', '沿卷探身，起身看小纸幅'),
        stop('dan-ba', '元 · 题为碑的纸本长卷', 'dan-ba', '从篆额沿楷书行列读到署日。纸本本幅长五米六三，沿柜走过一次便知道这段文字占多长。', '从卷首向左沿案走'),
        stop('zhu', '明 · 让长卷带着人走', 'zhu', '从右端《钟山》行至左端“枝山书”。中途停下，回头看刚走过多长一段。', '沿卷横移，转头回望'),
        stop('wu-chang-shuo-lin-shi-gu', '清 · 再写一次石鼓文', 'wu-chang-shuo-lin-shi-gu', '吴昌硕在立轴上自题节临石鼓文，署丙午，即1906年。比较开头的古文字拓影与眼前中堂上的墨书。', '退看全轴，由落款回想开场'),
        branch('xuan-shi-biao-daguan', 'tian-fa-shen-chen', '三国吴 · 刻石分图', 'tian-fa-shen-chen', '对照吴地刻石的拼接拓影，沿画面边界确认每一分图各自的范围。', '沿屏横移再回主廊')
      ]
    },
    {
      id: 'qin-han', group: '年代', title: '器铭、刻石与汉碑', style: 'qin-han', minutes: 9,
      theme: '从铜器铭文的拓影走到崖面与汉碑，观察文字怎样占据不同表面。',
      space: '铭文屏的前厅接高墙和岩面侧湾。', light: '屏幕限亮，岩面侧照，与之相邻的拓纸均匀受光。',
      next: ['wei-sui', 'seal', 'clerical'],
      stops: [
        stop('san-shi-pan', '西周 · 两篇器铭', 'san-shi-pan mao-gong-ding', '在两块屏之间比较拓影中的字列和字间距离。本次影像覆盖铭文，铜器外形与器高另见馆藏记录。', '站在两图之间转头'),
        stop('shi-gu-wen', '东周至秦 · 篆字成列', 'shi-gu-wen yishan', '从石鼓文拓卷走到峄山双拓，在两张同高的拓纸上找相对规整的纵列。', '先退看两列，再走近题记'),
        stop('lang-ya-tai', '秦与东汉 · 残文与整张拓纸', 'lang-ya-tai yuan-an-bei', '先观察琅琊台刻石拓本的边界，再看袁安碑中央的空缺如何打断纵列。', '近看边缘，退看全篇'),
        stop('shimen', '汉隶 · 岩面与碑阳', 'shimen li-cao-quan', '岩面的高低起伏从侧面最明显。转头读曹全碑的整张碑阳拓本，看横画怎样向两旁舒展。', '侧看岩面，正面读拓'),
        branch('shi-gu-wen', 'tai-shan-ke-shi', '秦 · 泰山残字', 'tai-shan-ke-shi', '现图只见存字，影像来源与馆藏条目分列。留意图中究竟保存了多少字。', '在原比例屏上近看'),
        branch('shimen', 'li-hua-shan', '东汉 · 华山庙碑', 'li-hua-shan', '在独立屏上查看馆方影像，再回主站与曹全碑拓纸比较行列。', '转向侧屏')
      ]
    },
    {
      id: 'wei-sui', group: '年代', title: '魏晋至隋：碑与帖分流', style: 'wei-sui', minutes: 10,
      theme: '从手边的一叶帖走向整面碑拓，两臂在智永的真草合书处会合。',
      space: '尺牍浅柜与拓墙构成分流的短廊。', light: '浅柜窄光，高墙漫光，合流处亮度接近。',
      next: ['tang', 'regular', 'wang-lineage'],
      stops: [
        stop('xuan-shi-biao-daguan', '曹魏 · 后世拓页中的钟繇', 'xuan-shi-biao-daguan jian-ji-zhi', '两件传统归属钟繇。先看《宣示表》在《大观帖》册页中的位置，再近看《荐季直表》右叶。', '从双开移向单叶'),
        stop('tian-fa-shen-chen', '吴与西晋 · 石刻和草书', 'tian-fa-shen-chen lu-ji-pingfu', '在吴地刻石的拓影与陆机传世纸本影像之间换一换观看距离，分别找字的外轮廓。', '先看屏边，再看字面'),
        stop('boyuan', '东晋 · 信札旁的一座碑', 'boyuan cuan', '王珣五行尺牍可以一眼读全。转身从下往上看爨宝子碑本幅，方折的收笔分布在整面文字里。', '俯看信札，转身抬头'),
        stop('zhang', '北魏 · 碑阳与造像题记', 'zhang shi-ping', '退后辨认张猛龙碑额与正文，再走近始平公造像记，寻找方折笔画和排列疏密的区别。', '退看整幅，靠近题记'),
        stop('zhi-yong', '隋 · 回到一叶真草', 'zhi-yong', '合流处只看一叶真草千文拓本。把眼光从方整的字移到连贯的线条，接往唐展。', '低头逐行看'),
        branch('tian-fa-shen-chen', 'suojing-yueyitie', '西晋与吴 · 帖页怎样传下来', 'suojing-yueyitie huangxiang-jijiuzhang', '先看《月仪帖》的行间，再转向《急就章》左叶。从“吴皇象书”的小字题名往左读，比较章草字与字之间的空隙。', '近读左叶章草起首'),
        branch('zhang', 'yuan-ju', '北魏 · 墓志与碑拓册', 'yuan-ju zheng-wen', '元君举墓志给出完整文字面，郑文公碑只取拓册一叶。两种边界决定了近看时所见的行数。', '先看方形界面再读小叶')
      ]
    },
    {
      id: 'tang', group: '年代', title: '大唐书脉', style: 'tang', minutes: 10,
      theme: '先看到整座碑，再走近读一开拓册，最后在有删改的文稿前回望碑首。',
      space: '挑高直厅，中央独立碑岛，拓册和稿桌分居侧边。', light: '碑首与侧面分明，基座保留接地影，稿桌独立补光。',
      next: ['yan-solo', 'ou-yan-liu', 'song'],
      stops: [
        stop('stele-front', '迎面 · 看全颜勤礼碑', 'yan', '站在能同时看到碑首、碑身和基座的距离。颜真卿为曾祖父撰书的这座碑，碑身及碑首高二米六八。', '退至整碑入眼，略抬头'),
        stop('stele-back', '绕碑 · 看厚度与碑阴', 'yan', '先沿侧边看石体厚度，再绕到背后读碑阴。现有原石照片覆盖碑阳与碑阴，侧边用于观察体量。', '绕右侧走到碑后'),
        stop('jiu-cheng', '碑入册 · 欧与柳', 'jiu-cheng xuan-mi', '欧阳询《九成宫》是含装裱的宋拓第四开双页，柳公权《玄秘塔》是一叶小拓纸。先看纸边，再比较正文所占的位置。', '低头近看双页，再转向单叶'),
        stop('jizhi', '离碑入纸 · 稿与草', 'jizhi sun-shupu', '颜真卿祭稿留下涂去与补写，孙过庭的《书谱》让密排的草字沿卷延伸。起身回望独立碑，看三种书写怎样进入同一展厅。', '俯看涂改，起身回望'),
        branch('jiu-cheng', 'yan-ta', '版本侧柜 · 拓册与石照', 'yan-ta li-shi-tai', '雁塔圣教序是拓册正文起首的双开，石台孝经是石碑照片。此处保留两张影像的原有比例。', '分辨书页边和摄影边'),
        branch('jizhi', 'huairen-shengjiao', '集王碑 · 篇题与正文', 'huairen-shengjiao', '靠近拓册正文起首一开。右叶看“怀仁集晋右将军王羲之书”一列，转向左叶辨“盖闻二仪”的笔势。', '从集字署款读向左叶正文')
      ]
    },
    {
      id: 'song', group: '年代', title: '两宋笔意', style: 'song', minutes: 10,
      theme: '从北宋一封信走到南宋半开尺牍，中途沿三张案桌读卷。',
      space: '低顶阅读厅，错列的短札与卷柜留出回望邻桌的视线。', light: '暗木柜边与柔和长条照明，出口错开卷面。',
      next: ['song-masters', 'huang-solo', 'yuan'],
      stops: [
        stop('tumu', '北宋 · 一封土母帖', 'tumu', '先看李建中这张信纸的完整边界，再读字在纸上的分布。一封信所占的空间，给后面的长卷提供参照。', '站在近处看全纸'),
        stop('hanshi', '苏轼 · 读到黄庭坚题跋', 'hanshi', '由右至左读两首诗，留意“年”“中”等字末笔的长竖。继续走到黄庭坚题跋，同一卷上的字突然变大。', '从卷首探身，沿卷向左'),
        stop('shusu', '两张长案 · 米芾与黄庭坚', 'shusu songfeng', '先看蜀素帖的绫地与行列，再看松风阁诗的字势。退开一步，两位书家的整段行气都能进入视野。', '沿案横移，再退一步'),
        stop('wuju-letter', '南宋 · 吴琚尺牍右半开', 'wuju-letter', '在这张小纸幅前收住脚步。右半开已有物理定标，完整信札另须合读左开。', '低头看一开，抬头找出口'),
        branch('tumu', 'meng-ying-shi-ba-ti', '北宋篆书 · 十八体书碑', 'meng-ying-shi-ba-ti', '站远使整张拓纸入眼，再走近看字形排列。刻石拓本与同厅的墨书信札提供另一种宋代经验。', '退看全幅，再近看一列'),
        branch('wuju-letter', 'lanting-dingwu', '宋拓 · 定武兰亭', 'lanting-dingwu', '从卷首题签读入宋拓定武本，沿墨拓寻找续接的字行。拓印的具体年代仍待核。', '看拓纸边缘和残损')
      ]
    },
    {
      id: 'yuan', group: '年代', title: '赵与鲜于：一卷一纸', style: 'yuan', minutes: 5,
      theme: '同一时代，两位书家的长卷和单纸让人以不同的速度阅读。',
      space: '一部长案与两件小纸幅相对，末端可横读碑文长卷。', light: '长案连续柔光，单页各有小范围补光。',
      next: ['zhao-solo', 'ming'],
      stops: [
        stop('dan-ba', '赵孟頫 · 走过碑文卷', 'dan-ba', '从篆额进入楷书正文，沿五米六三纸本本幅走到署日。', '先看通长，再沿卷走'),
        stop('xianyu-qi-jue', '鲜于枢与赵孟頫 · 两张原纸', 'xianyu-qi-jue zhao-mengfu-qianziwen', '鲜于枢七绝二首与赵孟頫千字文首幅相邻。靠近看完整原纸边，再比较一列字的连与断。', '转向对柜，近看两纸'),
        stop('miao-yan', '妙严寺记 · 从篆题到卷末', 'miao-yan', '由右首的篆题读入赵孟頫的楷书，再向左读至卷后题跋。注意卷上印章和书写者的变化。', '沿卷读至后跋')
      ]
    },
    {
      id: 'ming', group: '年代', title: '从册页到高轴', style: 'ming', minutes: 8,
      theme: '在册前低头，沿长卷横走，最后后退看完整的三米半高轴。',
      space: '小幅阅读区接长案和挑高端墙。', light: '册前柔光、长案连续光、高轴通幅洗光。',
      next: ['qing', 'cursive'],
      stops: [
        stop('qing-jing', '文徵明 · 一开与一幅', 'qing-jing zui-weng', '《太上常清静经》保留册页双开与装裱；《醉翁亭记》展示书写本幅。由纸边追到每一行的起处。', '低头读边界'),
        stop('xu-wei-qiuxing', '徐渭 · 秋兴第一幅', 'xu-wei-qiuxing', '看册页第一幅怎样容纳一段草书。一次停步即可看全这张正文原纸。', '近看行距'),
        stop('zhu', '祝允明 · 四米四的诗卷', 'zhu', '从《钟山》读起，边走边看九首诗展开，至“枝山书”收卷。', '从右端向左横移'),
        stop('wangduo-qingliang', '王铎 · 清凉山诗高轴', 'wangduo-qingliang', '退到整幅入眼，沿三米五一二高的画心抬头，再沿字势向下读。作品落款为1641年。', '后退，抬头看全幅'),
        branch('xu-wei-qiuxing', 'dong-songmasters', '董其昌怎样临苏', 'dong-songmasters', '董其昌此卷节临苏、黄、米、蔡。从“圣主忧民未解颜”起，沿卷向左比较各段行气。', '沿案读卷首'),
        branch('wangduo-qingliang', 'dong-qichang-caoshi', '两根垂轴', 'dong-qichang-caoshi tu-long-shanjushi', '董其昌草书诗轴与屠隆山居诗轴宽窄有别，比较两行相邻笔画之间留出的纵向空隙。', '后退两步转头对照')
      ]
    },
    {
      id: 'qing', group: '年代', title: '把古碑写进厅堂', style: 'qing', minutes: 8,
      theme: '从成对的立轴、四轴屏条和中堂里，读清人如何在纸上重新安排古文字。',
      space: '三面堂式展墙，各组轴前留有退看的位置。', light: '灰青墙洗亮整组纸幅，轴间保留暗缝。',
      next: ['seal', 'clerical', 'timeline'],
      stops: [
        stop('zhao-zhi-qian-five', '赵之谦 · 两轴之间', 'zhao-zhi-qian-five', '站在双轴的间隙前，分别看文字、装裱与两轴合观时的留白。', '退至双联同时入眼'),
        stop('wu-rang-zhi-nan-shan', '吴让之 · 四轴成篇', 'wu-rang-zhi-nan-shan', '沿四轴依次看篆书的纵列，再横向走一步，看轴间距如何影响整篇节奏。', '沿四轴侧移'),
        stop('li-yu-yue', '汉隶入堂 · 俞樾与郑簠', 'li-yu-yue li-zheng-fu', '俞樾把西狭颂文字写入窄轴；郑簠中堂给汉隶笔势更高的展开空间。先看外轮廓，再看横画。', '在两幅之间转头'),
        stop('wu-chang-shuo-lin-shi-gu', '吴昌硕 · 临石鼓的年代', 'wu-chang-shuo-lin-shi-gu', '读自署“节临石鼓文第一”与1906年落款，再回望前方几组纸轴。本幅写作年代和馆方题名分别保留。', '从款识退至全幅'),
        branch('wu-rang-zhi-nan-shan', 'wu-rang-zhi-five', '两位篆书家的对联', 'wu-rang-zhi-five xu-san-geng-seven', '在相同的观察距离看五言和七言两联，比较单轴宽度与字数。', '转身并看两联'),
        branch('li-yu-yue', 'li-gui-fu', '从五言联到横披', 'li-gui-fu li-he-shao-ji', '桂馥的两轴与何绍基的横披要求不同的读法。注意五言联的中缝与横披的横向延伸。', '沿横披移动目光')
      ]
    },
    {
      id: 'five-scripts', group: '书体', title: '五体之间', style: 'five-scripts', minutes: 8,
      theme: '篆、隶、楷、行、草各设一站，换一种书体，也换一种观看的姿势。',
      space: '五站围合，中心可望向相邻展位。', light: '纸色保持中性，拓墙和卷桌靠受光面区分。',
      next: ['seal', 'clerical', 'regular', 'running', 'cursive'],
      stops: [
        stop('yishan', '篆 · 高纸上的纵列', 'yishan', '站在两纸的中央读篆字列的纵向分布，再靠近看笔画转弯的形状。', '后退看列，近看弧线'),
        stop('li-li-qi', '隶 · 把眼光横过来', 'li-li-qi', '沿一行寻找横画向左右伸展之处，把一字的宽与高放在一起看。', '正面观察拓纸'),
        stop('jiu-cheng', '楷 · 把整碑带入册中', 'jiu-cheng', '在宋拓第四开双页上观察界栏、字的中轴和左右留白，纸边与装裱都在眼前。', '低头读一开'),
        stop('hanshi', '行 · 写字的人改变了节奏', 'hanshi', '由右向左读字形的大小变化，从苏书走入黄跋，注意字距如何跟着改变。', '探身沿卷读'),
        stop('zhu', '草 · 用脚读完一卷', 'zhu', '从相对独立的字看向连贯的行，沿四米多长的卷面走到落款。', '沿卷向左走')
      ]
    },
    {
      id: 'seal', group: '书体', title: '一面墙上的古文字', style: 'seal', minutes: 7,
      theme: '沿墙从器铭的黑地白字走到临写的纸上墨迹。',
      space: '一面长墙接一面回折短墙，中段留成对的比较位。', light: '拓纸用中性洗光，屏幕与纸轴白场协调。',
      next: ['qin-han', 'qing', 'clerical'],
      stops: [
        stop('san-shi-pan', '器铭 · 两种字列', 'san-shi-pan mao-gong-ding', '在两块铭文屏之间看一列的疏密，再转向另一件。所见字面来自拓影或刊图。', '在双屏中间转头'),
        stop('yuan-an-bei', '刻石 · 两种纵势', 'yuan-an-bei yishan', '比较袁安碑整张拓纸的纵列与峄山双拓的均匀排列，从整面移向一个字的弧线。', '先平视全幅，再靠近一列'),
        stop('shi-gu-wen', '石鼓 · 拓影与临写', 'shi-gu-wen wu-chang-shuo-lin-shi-gu', '从古铭拓影转头去看吴昌硕中堂，比较黑地白字与行笔可见的墨书，再找清末临写者的落款。', '转头比较同一传统'),
        stop('wu-rang-zhi-five', '五言与七言 · 看轴上布白', 'wu-rang-zhi-five xu-san-geng-seven', '看相近长度的两副对联如何容纳不同字数。比较时同时保留真实的轴宽。', '退至两组同框'),
        branch('yuan-an-bei', 'bi-luo-bei', '后来的古体字', 'bi-luo-bei meng-ying-shi-ba-ti', '唐碧落碑刻文与北宋梦英十八体书碑并看。碧落碑立碑者与未署名书者分列。', '沿侧墙看全幅')
      ]
    },
    {
      id: 'clerical', group: '书体', title: '隶书的横势', style: 'clerical', minutes: 8,
      theme: '由汉篆进入汉隶，在同一观察点看石上起伏和纸面横势。',
      space: '折尺形拓墙与一处向内收的双拓比较位相接。', light: '岩面可调侧光，双拓中性等亮；纸墨始终保留灰阶。',
      next: ['qin-han', 'qing', 'five-scripts'],
      stops: [
        stop('yuan-an-bei', '先看汉篆 · 袁安碑', 'yuan-an-bei', '在图中先找整齐的纵列，再注意中央下方空缺和纸面边缘。它为随后汉隶的横向展开提供参照。', '看整屏，靠近看一列'),
        stop('shimen', '石门颂 · 由侧面读到正面', 'shimen', '先看约二米六高的岩面，斜移两步观察起伏。转头看旁边拓片，同样的字进入了平整的纸面。', '斜走看岩面，转头看拓纸'),
        stop('li-li-qi', '礼器与曹全 · 两片拓纸', 'li-li-qi li-cao-quan', '从可同时看到两幅的位置比较横画的轻重和一行的疏密，再分别走近，找最向左右伸展的一笔。', '退至共享站位，再交替靠近'),
        stop('li-xi-xia', '从西狭到清人书斋', 'li-xi-xia li-yu-yue', '西狭颂以拓片分图上屏，俞樾把同篇文字写入高一米三四四的立轴。转头看两种字面怎样分行。', '正对拓屏，侧转看轴'),
        branch('li-li-qi', 'li-shi-chen', '四件东汉拓本', 'li-shi-chen li-yi-ying li-kong-zhou li-heng-fang', '依次看史晨、乙瑛、孔宙和衡方的拓文，先比整张拓纸的宽窄，再各挑一行看横画。', '沿同一面墙慢走'),
        branch('li-xi-xia', 'li-jin-nong', '清人写隶 · 组合图的边界', 'li-jin-nong li-yi-bing-shou', '看金农宽阔的笔画和伊秉绶五言联的组合关系。两件仍以原比例数字图展示。', '停在屏前看字面')
      ]
    },
    {
      id: 'regular', group: '书体', title: '一字怎样站稳', style: 'regular', minutes: 8,
      theme: '从方形墓志走到整幅碑拓，再到一开拓册，比较字的中轴和行间留白。',
      space: '高低两段展墙与一组三联斜面阅读位。', light: '高墙柔洗，拓册同亮，单叶用小范围补光。',
      next: ['ou-yan-liu', 'tang', 'wang-lineage'],
      stops: [
        stop('yuan-ju', '墓志和造像题记', 'yuan-ju shi-ping', '先辨元君举墓志近方形的文字面，再看始平公造像记较窄的纵向排列，观察字在各自行列中的位置。', '退看两件外形'),
        stop('zhang', '魏碑 · 整幅与单叶', 'zhang zheng-wen', '看张猛龙碑从碑额到正文的整体布局，再靠近郑文公碑拓册一叶找字的转折。', '退看整幅，近读一叶'),
        stop('jiu-cheng', '欧颜柳 · 同一观察距离', 'jiu-cheng yan-miao xuan-mi', '比较欧书双页的界栏、颜氏家庙碑双开的两列大字和玄秘塔小楷一叶。保留各件原有大小。', '转头沿三册读'),
        stop('le-yi', '传为二王 · 两张小楷叶', 'le-yi luoshen-13', '两件都是宋拓册中小幅拓纸，传统上分别归于王羲之、王献之。找同样大小的观察区域，比较行间空隙。', '俯近单叶'),
        branch('jiu-cheng', 'kong-miao', '唐 · 两种完整双开', 'kong-miao dao-yin', '虞世南孔子庙堂碑为宋拓，欧阳通道因法师碑为明拓；读两件双开的装裱边与正文边。', '先辨纸边再读字')
      ]
    },
    {
      id: 'running', group: '书体', title: '从一封信到一卷诗', style: 'running', minutes: 8,
      theme: '一封信可以一眼看全，一卷诗要横着走；顺着文字去找最合适的距离。',
      space: '从尺牍斜托进入连续横案，末端可以回望前三组。', light: '柔光跟随案长，绫本与纸本单独校色。',
      next: ['song', 'song-masters', 'cursive'],
      stops: [
        stop('boyuan', '一封信 · 两张纸', 'boyuan tumu', '伯远帖仅五行，土母帖本幅更宽。先从完整纸边感受手持书信的尺度。', '低头看全纸'),
        stop('jizhi', '一篇稿 · 读到改字', 'jizhi', '从第一段向左移动，找“从父”的涂去，再看后段的添改怎样打断原有行列。', '在删改处俯看'),
        stop('hanshi', '两部长卷 · 纸与绫', 'hanshi shusu', '把寒食帖长竖造成的行间空白与蜀素帖绫地上的书写相对照，沿桌往前走。', '沿桌比较纸面'),
        stop('songfeng', '诗卷 · 读松风阁', 'songfeng', '沿黄庭坚书写本幅观察字势的倾侧，退一步看整段行气。', '从近读退到全卷'),
        branch('boyuan', 'zhanghan', '手边的两通信札', 'zhanghan mengzhao', '张翰帖和传统归于柳公权的蒙诏帖各展示书写本幅。后者的作者及时代仍有不同判断。', '正面看纸边和残印'),
        branch('songfeng', 'he-shaoji-couplet', '单轴与册页', 'he-shaoji-couplet liu-yong-xingshu', '何绍基行书七言联只陈右轴本幅；刘墉书册展示选页。比较一轴与一页各有多长的行。', '先抬头看轴再看屏')
      ]
    },
    {
      id: 'cursive', group: '书体', title: '一笔能走多远', style: 'cursive', minutes: 7,
      theme: '从单页上可以追完的一笔，走到需要沿柜前行的一卷。',
      space: '从册页短柜绕到两张并列的草书长案。', light: '两张长案采用同色柔光，落笔和淡墨在案面上都看得清。',
      next: ['huang-solo', 'ming', 'five-scripts'],
      stops: [
        stop('lu-ji-pingfu', '墨迹影像与刻帖页', 'lu-ji-pingfu zhang-zhi-guanjuntie', '先看片上可见的墨色，再看传张芝冠军帖的黑地白字。刻帖页中仍可辨“知汝殊愁”等正文。', '在两件之间转头'),
        stop('wang-xizhi-yuanhuantie', '双钩廓填 · 远宦帖', 'wang-xizhi-yuanhuantie', '在这一纸摹本上跟着一行走，看相连笔画怎样分合。该纸的制作方式是双钩廓填。', '近看一行的连与断'),
        stop('sun-shupu', '密与疏 · 书谱与自叙帖', 'sun-shupu huaisu-zixutie', '在孙过庭《书谱》中挑出一行密排的草字，再转向怀素《自叙帖》，从“怀素家长沙”起沿卷看字距。', '来回转头找行距的变化'),
        stop('zhu', '走完祝允明的诗卷', 'zhu', '从右端诗题走到卷末“枝山书”。看一笔的连接，再把眼光放远到整行。', '逐段展卷再起身'),
        branch('sun-shupu', 'zhang-xu-gushi-sitie-detail', '诗卷与刻帖', 'zhang-xu-gushi-sitie-detail huaisu-xiaocao', '从传张旭《古诗四帖》的右端展开，顺着五色笺横读四首诗。转身到《经训堂法帖》的《小草千字文》正文页，辨“天地玄黄”一行的字距。', '从右端卷首读起'),
        branch('zhu', 'wang-duo-caozhongtang', '王铎 · 竖着读草书', 'wang-duo-caozhongtang', '把横向走读长卷的动作换成抬头，沿整轴字列向下看。', '退一步，抬头读轴')
      ]
    },
    {
      id: 'yan-solo', group: '书家', title: '颜真卿：碑与稿', style: 'yan-solo', kind: '单人展', minutes: 8,
      theme: '近看手稿中的改字，抬头还能看见家碑。',
      space: '碑、稿桌、拓墙围成三角，保留稿桌至碑首的视线。', light: '石碑侧照，稿桌漫光，墨拓墙均匀补光。',
      next: ['tang', 'ou-yan-liu', 'running'],
      stops: [
        stop('duo-bao', '多宝塔碑 · 从一幅拓影开始', 'duo-bao', '先看墨拓单幅的字怎样排列，再寻找下一站整座碑的轮廓。屏上展示范围与原刻尺寸分列。', '正看拓影，抬头找碑'),
        stop('yan', '颜勤礼碑 · 走到家碑旁', 'yan', '先看碑首连碑身的全高，再沿碑侧走向背面。颜真卿为曾祖父撰书，家族记忆以一座碑留下。', '绕碑侧，抬头看碑首'),
        stop('jizhi', '祭侄文稿 · 看见改字', 'jizhi', '在七十七厘米长的书写本幅中，从“从父”的涂去处读起，再向左看反复删改的笔迹。起身回望碑。', '俯看再回望'),
        stop('zhengzuo', '墨拓本与拓册', 'zhengzuo yan-miao', '争座位帖在墨拓本中保留行书布局。转头看颜氏家庙碑第四开双页，字与字之间显出另一种秩序。', '并看拓本与一开册'),
        branch('zhengzuo', 'liuzhongshi', '刘中使帖 · 一札军情', 'liuzhongshi', '眼前是书札的完整本幅。先读右首的“近闻”，再移向左端“足慰也”，看消息转折处行草的疏密。', '从右向左读完一札')
      ]
    },
    {
      id: 'zhao-solo', group: '书家', title: '赵孟頫：碑文写在纸上', style: 'zhao-solo', kind: '单人展', minutes: 6,
      theme: '沿纸本碑文长卷从篆额走到署日，再看碑记长卷与千字文小页。',
      space: '一张长案通向小册龛，再接另一张读卷长案。', light: '长案连续等亮，小册收光。',
      next: ['yuan', 'regular'],
      stops: [
        stop('dan-ba', '胆巴碑 · 从篆额走到署日', 'dan-ba', '本幅高三十三点六厘米、长五米六三。沿楷书行列向左走，卷末另纸题跋另列。', '沿卷从右向左慢走'),
        stop('miao-yan', '妙严寺记 · 沿卷读碑记', 'miao-yan', '牟巘撰文，赵孟頫书。沿卷从右向左，观察篆题转入楷书正文时字形和字号的变化。', '从篆题向左横读'),
        stop('zhao-mengfu-qianziwen', '行草千字文 · 一纸首幅', 'zhao-mengfu-qianziwen', '离开长卷后读一张十三点七厘米宽的册页，寻找起笔到收笔的变化。馆方书体栏著录草书。', '靠近单幅看纸边')
      ]
    },
    {
      id: 'huang-solo', group: '书家', title: '黄庭坚：长线与留白', style: 'huang-solo', kind: '单人展', minutes: 7,
      theme: '由七米多的草书卷进入短一些的行书卷，找到同一书家的线与空白。',
      space: '一长一短的平行阅读位，在数字展卷处合流。', light: '长柜各段等亮，短柜独立校准纸色。',
      next: ['song-masters', 'song', 'cursive'],
      stops: [
        stop('huang-tingjian-zhushangzuo', '诸上座帖 · 七米多的草书', 'huang-tingjian-zhushangzuo', '从端部看七米二九五长的本幅，沿柜走到中段再转身。馆方著录全幅九十二行。', '沿长案走，回看卷首'),
        stop('songfeng', '松风阁诗 · 线条之间', 'songfeng', '从近处看一行的倾侧，再看相邻两行间空白的宽窄。比一比刚才的草书与眼前行书。', '略退后观察行间'),
        stop('huang-tingjian-libai-shi', '草书李白诗 · 从现存开头读起', 'huang-tingjian-libai-shi', '这卷开头缺八十字。从现存的“迢迢访仙城”一带向左读，看长线怎样回转。', '从可见首行向左读'),
        branch('huang-tingjian-libai-shi', 'hanshan-pang', '寒山子庞居士诗 · 沿卷读大字', 'hanshan-pang', '由引首向左展开黄庭坚的大字行书，找到“我见黄河水”，沿着“水”字长画读向下一行，再读至卷后题识。', '从引首向左读')
      ]
    },
    {
      id: 'wang-lineage', group: '书家', title: '王羲之的字怎样留下来', style: 'wang-lineage', kind: '传承群展', minutes: 8,
      theme: '沿摹写、刻石、传拓、集字与再临的路径，读各种版本留下的证据。',
      space: '版本柜相对，纸本和数字屏在同一观察点可分别读清。', light: '墨本与拓本各自校灰，比较位压低亮屏反射。',
      next: ['wei-sui', 'tang', 'seal'],
      stops: [
        stop('lanting-shenlong', '同文两本 · 神龙与定武', 'lanting-shenlong lanting-dingwu', '唐摹神龙本传统归于冯承素。定武本为刻石系统宋拓，可从卷首题签进入拓文。在同一观看点对照墨线、拓文和残损。', '转头比较墨本与拓影'),
        stop('wang-xizhi-yuanhuantie', '传世摹本 · 两通信', 'wang-xizhi-yuanhuantie kuaixue', '远宦帖采用双钩廓填，快雪时晴帖按传世摹本呈现。分别找纸面所见的行列与字边。', '在两纸间近看'),
        stop('wang-xizhi-shiqitie', '十七帖 · 旧拓与清人临写', 'wang-xizhi-shiqitie wang-shu-lin-shiqitie', '先在旧拓中读正文选页，再转向王澍临本。王澍款署1726年，墨书呈现重新落笔后的字形。', '从拓页移向临本'),
        stop('huairen-shengjiao', '怀仁 · 集字成篇', 'huairen-shengjiao', '在右叶辨认怀仁的集字署款，再看左叶“盖闻二仪”以下的字。逐开比较同一篇碑文中行气的衔接。', '对照篇题与正文'),
        branch('wang-xizhi-yuanhuantie', 'pingan-heru-fengju', '一卷三帖与传王献之书', 'pingan-heru-fengju wang-xianzhi-zhongqiu', '三通信札合为一个馆藏单元。邻件中秋帖传统归于王献之，现本是后世临本，馆方列出相关判断。', '转身看两种传世范围')
      ]
    },
    {
      id: 'song-masters', group: '书家', title: '宋人笔下', style: 'song-masters', kind: '书家群展', minutes: 6,
      theme: '先在一卷里找出苏轼与黄庭坚，再看米芾及后世临苏的笔迹。',
      space: '三个阅读位围出一个可以原地比较的中央位置。', light: '三个阅读面独立受光，后世传承屏退到侧边。',
      next: ['song', 'huang-solo', 'ming'],
      stops: [
        stop('hanshi', '同一卷上的两位书家', 'hanshi', '从苏轼正文向左读到黄庭坚以“东坡此诗似李太白”起的题跋。留意转入题跋时字的大小如何改变。', '沿卷越过两人交接处'),
        stop('songfeng', '黄庭坚与米芾', 'songfeng shusu', '两张长卷相邻，站在中间转头看行势，再靠近比较绫本与纸本的底色。', '原地对读两卷'),
        stop('dong-songmasters', '董其昌如何读宋人', 'dong-songmasters', '董其昌自题节临苏、黄、米、蔡。现图是临苏段：找“圣主忧民未解颜”开头，回望寒食帖。', '从页首回看苏书'),
        {...branch('dong-songmasters', 'su-qianchibi', '前赤壁赋 · 两人接笔处', 'su-qianchibi', '在“誦明月之詩”旁找一列小字。隔着印记，两边的大字有哪里写得不一样？', '沿案向左还能读到赋末和卷后题记。'), passage: chibiJoin}
      ]
    },
    {
      id: 'ou-yan-liu', group: '书家', title: '欧颜柳：三家一案', style: 'ou-yan-liu', kind: '书家群展', minutes: 5,
      theme: '把三家楷书拓册放在同一距离，比较中轴、字列和纸页边界。',
      space: '三组低阅读位朝向同一片可退看的空地。', light: '各册同色背衬、同亮阅读面，便于比较。',
      next: ['regular', 'yan-solo', 'tang'],
      stops: [
        stop('jiu-cheng', '欧阳询 · 双页的界栏', 'jiu-cheng hua-du', '读《九成宫》第四开与《化度寺》第二开。两件都保留装裱，找列与边界的相对位置。', '近看双开界栏'),
        stop('yan-miao', '颜真卿 · 一开中的大字', 'yan-miao', '在这一开上看两半面各自的字列，再转头与欧书的疏密相比。', '沿柜侧移两步'),
        stop('xuan-mi', '柳公权 · 小楷拓本一叶', 'xuan-mi', '眼前拓纸宽十点二厘米、高二十点六厘米。读完一叶退回来，把三家实际展出的纸幅一起收入眼底。', '先近读，后退同看三家'),
        branch('jiu-cheng', 'huang-fu', '欧书单叶', 'huang-fu', '皇甫诞碑展出第三开右叶整张拓纸，与前方两个含装裱双开比较。', '近看单叶'),
        branch('xuan-mi', 'shen-ce', '神策军碑 · 宋拓存世上册', 'shen-ce', '展出存世上册正文起首的一叶。本机原始档另存上册 PDF，可合看其余叶次。', '看起首页再读原档')
      ]
    }
  ];

  // These records supplement the catalogue and its per-image attribution.
  // "source" identifies the collection record, which may describe a larger
  // object than the local image. The local image's coverage is explicit in text.
  const npm = id => 'https://digitalarchive.npm.gov.tw/Collection/Detail/' + id + '?dep=P';
  const dpm = id => 'https://www.dpm.org.cn/collection/handwriting/' + id + '.html';
  const met = id => 'https://www.metmuseum.org/art/collection/search/' + id;
  const notes = {
    'hanshan-pang': {
      version: '黄庭坚大字行书卷', roles:{书:'黄庭坚'},
      text:'从引首向左读入“我见黄河水”。长画跨过行间的空白，卷末可接着读署题和后题。',
      source:npm(911)
    },
    'sun-shupu': {
      version:'孙过庭《书谱》现存上卷', roles:{书:'孙过庭'},
      text:'从卷首自题“书谱卷上”沿草书字行向左读，卷末可见“垂拱三年写记”。'
    },
    yishan: {
      version: '郑文宝重刻石拓本', original: '秦，前219年原立', recut: '北宋，993年郑文宝据徐铉本重刻', impression: '或为20世纪',
      roles: { 原书: '传李斯', 重刻: '郑文宝' }, scope: '两张未装裱拓纸',
      text: '前219年原立，传李斯书。郑文宝于993年据徐铉本重刻。眼前为重刻石的两张拓纸，馆方定为或20世纪拓。两纸均高约150.5厘米，分别宽82、76厘米。',
      source: 'https://artmuseum.princeton.edu/art/collections/objects/41302'
    },
    shimen: {
      version: '岩面模型与拓片', original: '东汉，148年', scope: '刻面及旁置拓片；岩面起伏据摄影估算', scaleStatus: 'estimated',
      text: '刻面约宽205、高261厘米，岩面外形和起伏据照片估算。可从侧面观察模型，再与拓片对照。',
      source: 'https://www.htq.gov.cn/hzshtqzf/zjht/lswh/201003/ba990e3bf26940508a77e204d5546c26.shtml',
      rubbingReference: npm(34504)
    },
    yan: {
      version: '原石两面摄影', original: '唐，779年立', roles: { 撰书: '颜真卿' }, scope: '碑阳、碑阴摄影；侧面几何呈现厚度',
      text: '碑身及碑首高268厘米，碑身宽92厘米。现有照片覆盖碑阳、碑阴；侧边供观察厚度。馆方记录三面有字。',
      source: 'https://www.beilin-museum.com/index.php?a=index&aid=2582&c=View&m=home'
    },
    cuan: {
      version: '墨拓本幅', original: '东晋，405年刻', text: '现展拓纸本幅宽57.3、高158.5厘米。方折收笔介于隶楷间。', source: npm(16062)
    },
    zhang: {
      version: '碑阳拓本', original: '北魏，522年刻', text: '本幅只含碑阳，纸宽87.5、高190.8厘米，可辨上方碑额与正文。', source: npm(27035)
    },
    hanshi: {
      version: '墨迹手卷', original: '北宋，诗作于1082年，书成在后', roles: { 书: '苏轼', 题跋: '黄庭坚等' },
      text: '本幅高34.2、长199.5厘米。由右读苏轼正文，再读黄庭坚“东坡此诗似李太白”起的大字题跋。', source: npm(14714)
    },
    zhu: {
      version: '墨迹手卷', original: '明；本幅未署年款', text: '本幅长441.1、高24.5厘米，右端起《钟山》，左端署“枝山书”，收自作九首七律。', source: npm(2516)
    },
    'shi-gu-wen': {
      version: '两件拓本手卷', original: '东周铭刻', impression: '17世纪',
      text: '十段石鼓拓文装为两卷。东周指铭刻的年代，两卷十七世纪拓本沿长案分别铺开，来自大都会艺术博物馆。', source: met(39890)
    },
    'san-shi-pan': {
      version: '旧拓刊图', original: '西周器铭', imageDate: '1912年刊印', text: '本机影像取1912年《神州大观》所刊铭文旧拓，画面主体是铭文，原器与刊图分别著录。',
      source: 'https://digitalarchive.npm.gov.tw/Collection/Detail/1462?dep=U'
    },
    'mao-gong-ding': {
      version: '铭文图', original: '西周器铭', text: '眼前是铭文图。器身、台北故宫的拓本横披与本张图像分别记尺。', source: 'https://digitalarchive.npm.gov.tw/Collection/Detail/1438?dep=U'
    },
    'tai-shan-ke-shi': {
      version: '残字影像', original: '秦原刻', roles: { 书: '传李斯' }, text: '本机仅有353×572像素的存字图。馆方藏品与此公开影像是否为同一件仍待核。',
      source: 'https://www.dpm.org.cn/collection/impres/234107.html'
    },
    'yuan-an-bei': {
      version: '整张拓纸影像', text: '图中可见纸边、中央偏下的空缺和色卡。纸面尺寸待核，屏幕保留影像比例。', source: npm(34505)
    },
    'bi-luo-bei': {
      version: '拓片', roles: { 立碑: '李训、李谊、李譔、李谌等', 书: '未署' },
      text: '李训、李谊、李譔、李谌等为立碑者，书者未署。本机图可见拓印范围，纸面尺度待核。',
      source: 'https://catalog.digitalarchives.tw/item/00/14/f8/1c.html', roleReference: 'https://www.dpm.org.cn/Uploads/pdf/3818/T00027_00.pdf'
    },
    'wu-chang-shuo-lin-shi-gu': {
      version: '节临纸本中堂', original: '清末，1906年自署', text: '自署丙午（1906年）节临石鼓文。馆方题名为《民国吴昌硕石鼓中堂》，展线据作品纪年入清末。', source: npm(30826)
    },
    'zhao-zhi-qian-five': {
      version: '装裱对联两轴', text: '装裱全幅高235厘米，各轴宽59.7厘米。并置宽121.8厘米中含约2.4厘米陈列缝。', source: met(55495)
    },
    'wu-rang-zhi-five': {
      version: '五言联本幅两轴', text: '每轴书写本幅宽27.8、高98厘米，轴间留6厘米。组合宽度含该陈列缝。', source: npm(31465)
    },
    'wu-rang-zhi-nan-shan': {
      version: '四轴书写本幅', text: '四轴各宽31、高131厘米，轴间各留8厘米。作品名取自所书《诗经·南山有台》。', source: met(75814)
    },
    'xu-san-geng-seven': {
      version: '七言联本幅两轴', text: '每轴宽19.5、高100.5厘米，两轴之间留6厘米。', source: npm(34812)
    },
    'li-gui-fu': { version: '五言联本幅两轴', text: '每轴宽26、高114厘米，轴间留4厘米，合观宽56厘米。', source: npm(31389) },
    'li-xi-xia': { version: '摩崖拓片正幅影像', text: '展位选用正幅校本。阅览中可查看馆方同组其他图版，包括碑侧瑞兽，正幅纸面尺寸待核。', source: npm(34617) },
    'li-yu-yue': { version: '墨书立轴', original: '清，俞樾书', text: '俞樾将西狭颂文字写入32×134.4厘米的纸本立轴，可与仇靖署名的东汉刻文拓影并看。', source: npm(30962) },
    'li-shi-tai': { version: '石碑摄影', text: '馆方记四块碑身石板各高590、宽120厘米。眼前照片不能据此恢复整碑的厚度和垂直全幅。', source: 'https://beilin-museum.com/INDEX.PHP?a=index&aid=2452&c=View&m=home' },
    'xuan-shi-biao-daguan': { version: '宋拓《大观帖》双开', original: '曹魏传统归属', roles: { 原书: '传钟繇' }, text: '这张宋拓双开含《宣示表》起首，馆方分为行楷。', source: npm(17016) },
    'jian-ji-zhi': { version: '拓本册右叶', roles: { 原书: '传钟繇' }, text: '传统归属钟繇，陈列第一开右叶整张拓纸，宽15.8、高27.3厘米。', source: npm(27599) },
    'le-yi': { version: '宋拓册右叶', roles: { 原书: '传王羲之' }, text: '传统归属王羲之。眼前为宋拓册第三开右叶，13厘米左右的宽度指拓纸本幅。', source: npm(22136) },
    'luoshen-13': { version: '宋拓册右叶', roles: { 原书: '传王献之' }, text: '传统归属王献之。本站定标宋拓册第十六开右叶，宽10.2、高18.2厘米。', source: npm(22716) },
    'jiu-cheng': { version: '宋拓册第四开双页', roles: { 原书: '欧阳询' }, text: '宋拓册第四开完整双页含装裱，宽34.8、高30.8厘米。读右叶“皇帝”一列及两侧边栏。', source: npm(20595) },
    'hua-du': { version: '宋拓册第二开双页', text: '宋拓册第二开完整双页含装裱，宽39.6、高30.1厘米。', source: npm(1948) },
    'xuan-mi': { version: '小楷拓本单叶', roles: { 原书: '柳公权' }, text: '小楷拓本第二开右叶，纸幅宽10.2、高20.6厘米。展件的尺度以这一叶为准。', source: npm(29090) },
    'yan-miao': { version: '墨拓册第四开双页', text: '第四开含装裱，宽28.7、高28.2厘米；两半面各可见两列大字。', source: npm(29634) },
    'huairen-shengjiao': {
      version: '唐集字碑的分幅拓影', original: '东晋王羲之书迹；唐怀仁集字', roles: { 书迹来源: '王羲之', 集字: '怀仁' }, scope: '正文起首一开，含篇题与集字署款',
      text: '唐代怀仁集王羲之书迹成碑。展屏呈现拓册正文起首一开，右叶有篇题和集字署款，左叶由“盖闻二仪”起；馆方图组可继续翻阅。', source: npm(36283)
    },
    'lanting-shenlong': {
      version: '唐摹神龙本', original: '东晋王羲之原书', copy: '唐摹，传冯承素',
      roles: { 原书: '王羲之', 摹: '传冯承素' }, text: '唐代传世摹本，传统归冯承素，具体摹者有争议。展示纸本书写区域，宽69.9、高24.5厘米。', source: dpm(228279)
    },
    'lanting-dingwu': {
      version: '定武刻石系统宋拓', original: '东晋王羲之原书', impression: '宋拓，具体拓年待核', scope: '宋拓定武本卷面',
      text: '定武刻石系统宋拓本，具体拓年待核。从卷首题签可读入拓文。', source: npm(14853)
    },
    jiuhua: {
      version: '清乾隆三希堂刻帖', original: '五代杨凝式原书', recut: '清乾隆刻帖', impression: '拓年待核', scope: '清刻拓本《韭花帖》正文，同开两叶',
      text: '清乾隆《三希堂法帖》第五册所收的杨凝式《韭花帖》。主图右叶自“昼寝乍兴”起，左叶末署“七月十一日凝式状”，全札同开可读。', source: npm(22053)
    },
    jizhi: {
      version: '墨迹手稿本幅', original: '唐，758年', text: '颜真卿祭稿本幅高28.2、宽77厘米，含涂改与历史印记。后方拖尾及鲜于枢等人题跋另列。', source: npm(3)
    },
    boyuan: { version: '传世墨迹尺牍', text: '王珣五行纸本尺牍，宽17.2、高25.1厘米。书写纸与后加引首、题跋分别处理。', source: dpm(228199) },
    mengzhao: { version: '传柳公权墨迹', roles: { 传统归属: '柳公权' }, text: '传统归属柳公权，馆方亦列宋人据《翰林帖》大意书写的判断。此处保留两种著录层次。', source: dpm(231095) },
    zhanghan: { version: '纸本书写本幅', text: '本幅登记宽31.7、高25.1厘米。现图边界与登记宽高比尚有差异，保留图像比例及登记尺幅。', source: dpm(234567) },
    songfeng: { version: '行书本幅', text: '黄庭坚本幅登记长219.2、高32.8厘米。现图裁边与登记宽高比略异，按原比例保留图面。', source: npm(43) },
    'he-shaoji-couplet': { version: '右轴书写本幅', text: '馆藏为七言联；眼前定标的只是右轴，宽31.3、高130厘米。', source: npm(27967) },
    'wangduo-qingliang': { version: '纸本立轴', original: '明，1641年', text: '据1641年纪年入明代。画心宽74.3、高351.2厘米，装裱尺寸另列。', source: met(49029) },
    'wuju-letter': { version: '尺牍右半开', text: '有定标的右半开宽13.9、高25.8厘米。完整尺牍须合读左开，左开另作资料图。', source: npm(27230) },
    kuaixue: { version: '传世摹本', original: '东晋王羲之原书', text: '传统为王羲之书，现存传世摹本。右开只展示尺牍本幅。', source: npm(19) },
    'pingan-heru-fengju': { version: '传世摹本合卷', original: '东晋王羲之原书', text: '三通信札合为一个馆藏单元，依传世摹本的卷序横陈，可沿卷寻找各札间的接缝。', source: npm(1) },
    'wang-xizhi-yuanhuantie': { version: '双钩廓填本', original: '东晋王羲之原书', text: '传世纸本为双钩廓填，纸面宽21.5、高24.8厘米；《十七帖》也收其文。', source: npm(2) },
    'wang-xianzhi-zhongqiu': { version: '后世临本', roles: { 传统归属: '王献之', 临写: '宋人，馆方列米芾说' }, text: '传统归属王献之。北京故宫指出现本为不完全临本，多数学者认为出自北宋米芾。', source: dpm(228204) },
    'wang-xizhi-shiqitie': { version: '旧拓《十七帖》册', scope: '三张正文选页，另有册后题跋', text: '正文开首、服食、彼土三幅可分别阅读；册后曹溶题跋另列。拓册与清人王澍临本分开记载。', source: npm(1986) },
    'wang-shu-lin-shiqitie': { version: '王澍临本', original: '清，1726年自署', text: '王澍临王羲之十七帖，署1726年。这里展示《积书岩》所收右页原纸。', source: npm(20335) },
    zhengzuo: { version: '墨拓本', roles: { 原书: '颜真卿' }, text: '书者颜真卿，现展墨拓纸面宽114.5、高82.5厘米。', source: npm(15189) },
    liuzhongshi: { version: '纸本行草书札', roles: { 书者: '颜真卿' }, scope: '书札本幅一开及边绫', text: '台北故宫著录颜真卿《刘中使帖》。展屏可从右首“近闻刘中使”读到左末“足慰也”。全册的题签、题跋和附页可另翻阅。', source: npm(20640) },
    'dong-songmasters': { version: '董其昌节临本', original: '明', roles: { 临书: '董其昌', 所临书家: '苏轼、黄庭坚、米芾、蔡襄' }, text: '全卷节临苏、黄、米、蔡，馆方著录行楷。沿卷由“圣主忧民未解颜”起的临苏段向左展读。', source: npm(2685) },
    'su-qianchibi': { version: '明人补书卷首的宋卷', original: '北宋苏轼', roles: { 正文: '苏轼', 补书: '明文徵明' }, passage: chibiJoin, scope: '明补卷首与苏轼书迹连续展读', text: '卷首三十六字由文徵明补写。“誦明月之詩”在补纸上，旁有项元汴的小字说明。向左看过钤印，可见苏轼原书；继续向左，赋末、自识和卷后题记也保存在卷面上。', source: npm(882) },
    'huaisu-zixutie': { version: '台北故宫故书000381本', scope: '从卷首向左展读', text: '从“怀素家长沙”起向左读，右隔水与朱印位于起首。采用故书000381这一馆藏号。', source: npm(14890) },
    'huaisu-xiaocao': { version: '《经训堂法帖》刻帖本', scope: '正文起首一页', text: '同册先收其他书作。展屏由本帖“天地玄黄”起，馆方第24至32图是小草千文正文，可翻至卷末的纪年款。', source: npm(27408) },
    'huangxiang-jijiuzhang': { version: '《垂裕阁法帖》刻帖拓页', roles: { 传统归属: '皇象' }, text: '《垂裕阁法帖》第一册第15图左叶题“吴皇象书”，接第一章“急就奇觚与众异”；正文可续读至第31图。右叶仍是前帖。', source: npm(29982) },
    'zhang-xu-gushi-sitie-detail': { version: '传张旭 · 四诗正文', roles: { 传统归属: '张旭' }, text: '辽宁省博物馆藏《古诗四帖》，又称《草书古诗四首》。沿五色笺从右向左读，庾信《步虚词》二首在前，谢灵运的两篇赞在后。', scope: '沿五色笺从右向左读完四诗正文。原存局部另见图源，卷后题跋另计。', source: 'https://zhuanti.mct.gov.cn/lnsbwg2022.html' },
    'zhang-zhi-guanjuntie': { version: '刻帖页', roles: { 传统归属: '张芝' }, text: '传张芝，《淳化祖帖》页。现图见“历代名臣法帖第二”、汉张芝书题及“知汝殊愁”等草书正文。', source: npm(16300) },
    'wang-duo-caozhongtang': { version: '墨书立轴', text: '按台北故宫《清王铎草书中堂》入清；宽49.3、高173.3厘米为书写本幅。', source: npm(34058) },
    'huang-tingjian-zhushangzuo': { version: '草书手卷本幅', text: '黄庭坚书写本幅长729.5、高33厘米，共92行。现图已排除左侧后跋与隔水。', source: dpm(228218) },
    'huang-tingjian-libai-shi': { version: '草书残卷', text: '馆题《宋黄庭坚书李白诗》，故书000390。原卷缺前八十字，从“迢迢访仙城”等现存起首数行向左横读。', source: npm(13913) },
    'dan-ba': { version: '墨迹纸本碑文卷', roles: { 撰书: '赵孟頫' }, text: '纸本书写本幅长563、高33.6厘米，从篆额至卷末署日。另纸题跋与右端隔水排除在此尺幅以外。', source: 'https://commons.wikimedia.org/wiki/File:赵孟頫楷书帝师胆巴碑卷.png', measurementReference: 'https://www.dpm.org.cn/subject_zhaomengfu/achievement/245821.html' },
    'miao-yan': { version: '纸本碑记长卷', roles: { 撰: '牟巘', 书: '赵孟頫' }, text: '约1309至1310年。连续展卷包括卷首篆题、书写本幅与卷后题跋。', source: 'https://artmuseum.princeton.edu/art/collections/objects/36273' },
    'zhao-mengfu-qianziwen': { version: '纸本首幅', original: '元，1321年', text: '馆题行草，书体栏为草书，作于1321年。展位按原寸陈列正文首幅，宽13.7、高25.6厘米。', source: npm(593) }
  };

  const references = [
    { title: '西安碑林新馆 · 中央大厅', url: 'https://www.beilin-museum.com/uploads/allimg/20260518/2-26051Q5361S32.jpg', source: 'https://www.beilin-museum.com/index.php?a=index&aid=4803&c=View&m=home', observation: '中央题壁与两侧琥珀色边线帮助分流。总厅借门框和低位光提示方向。' },
    { title: '纽约大都会 · 董阳孜《对话》', url: 'https://cdn.sanity.io/images/cctd4ker/production/5cda99a703138f0ddac0d2095844bd4a42cb86fa-1520x855.jpg', source: 'https://www.metmuseum.org/perspectives/tong-yang-tze-monumental-calligraphy', observation: '两翼大字与中央门洞同框。大厅把展名与门洞放在同一视线内。' },
    { title: '西安碑林 · 第二展室', url: 'https://www.beilin-museum.com/uploads/allimg/20250127/2-25012H01213353.JPG', source: 'https://beilin-museum.com/index.php?a=index&aid=281&c=View&m=home', observation: '一侧亮碑面、暗侧面与连续远门相互衬托。唐展保留碑顶和基座的轮廓。' },
    { title: '西安碑林 ·《南中金石志》', url: 'https://www.beilin-museum.com/uploads/allimg/20251218/2-25121PZ50RR.JPG', source: 'https://www.beilin-museum.com/index.php?a=index&aid=4744&c=View&m=home', observation: '中央独立柜两侧有通长壁柜。从斜角可见对墙倒影，应用来检查拓墙的反光。' },
    { title: '北京故宫 · 午门《兰亭特展》', url: 'https://www.dpm.org.cn/Uploads/File/2018/11/13/u5bea7335ccae3.pdf#page=4', observation: '年鉴第58页右上图可见沿墙柜与中央桌椅。相对展柜错开，比较位让出主通道。' },
    { title: '东京国立博物馆 ·《颜真卿》展图19', url: 'https://theme.npm.edu.tw/Academic/ChineseArtDownload.ashx?bid=6112&eid=0#page=11', observation: '绿衬斜柜旁有端景拓本。比较厅以背衬区分空间，三件拓册的纸面保持中性。' },
    { title: '东京国立博物馆 ·《颜真卿》展图28', url: 'https://theme.npm.edu.tw/Academic/ChineseArtDownload.ashx?bid=6112&eid=0#page=16', observation: '说明牌受光区域与牌面相合。展签独立照亮，阅读时保留展墙明暗。' },
    { title: '东京国立博物馆 · 国宝室图1', url: 'https://theme.npm.edu.tw/Academic/ChineseArtDownload.ashx?bid=10377&eid=0#page=2', observation: '暗室中手卷横贯长柜，说明板置于侧面。长柜设置近读和退看两种观看距离。' },
    { title: '台北故宫 ·《国宝聚焦》图33', url: 'https://theme.npm.edu.tw/Academic/ChineseArtDownload.ashx?bid=10377&eid=0#page=14', observation: '图33记录玻璃反射，图34可对照遮挡后的效果。以三个俯视角检查高光会不会遮字。' }
  ];

  const introductions = {
    "shimen": "迎面看，《石门颂》的刻面比人还高。往侧边挪一步，看字怎样落在有起伏的岩面上，再对照拓片里的同一处。",
    "yan": "这座碑从碑身到碑首高二米六八。沿正面的一列字抬眼往上看，再绕到碑阴，对比两面的字距。",
    "hanshi": "从右端读苏轼的两首寒食诗，留意前后字势的变化。读到“东坡此诗似李太白”，执笔人已经换成黄庭坚。",
    "yishan": "两张拓纸一样高，第二张略窄。走近第二张找郑文宝的题记，那是秦代刻文经宋人重刻留下的线索。",
    "cuan": "在这张一人高的墨拓上挑一个转折，看笔画怎样折出方角。再退一步，这些方折的字便排成了一整面。",
    "zhang": "先抬眼找碑额，再顺着下方的正文往下读。这张高近一米九的拓纸，收的是《张猛龙碑》的正面。",
    "zhu": "祝允明把自己写的九首七律连成四米多长的一卷。由右端《钟山》向左走，末尾可以找到“枝山书”的落款。",
    "shi-gu-wen": "古时刻在十面石鼓上的文字，后来被拓在纸上，装成两卷。沿着第一卷的黑色拓面找存下的字，再切换到第二卷。",
    "san-shi-pan": "这张旧拓刊于一九一二年的《神州大观》。在密排的白字里选一列往下读，比较相邻两字之间留下的黑地。",
    "tai-shan-ke-shi": "旧影只留下部分刻字。沿字的轮廓看哪些线条还连得起来。这张照片所对应的具体拓本仍待考。",
    "yuan-an-bei": "中央偏下有一处醒目的圆形空缺。沿着它上方的一列字往下看，便能看出空缺打断了哪些篆字。",
    "lang-ya-tai": "这张拓纸留下琅琊台刻石的传世文字。可从字形清楚的一列开始，顺着纵行看刻痕在哪些地方渐渐模糊。",
    "meng-ying-shi-ba-ti": "梦英将不同写法刻在一碑上。先看整张拓片如何分栏，再挑两栏，比较笔画的弯曲和字身的宽窄。",
    "wu-chang-shuo-lin-shi-gu": "款识里的“丙午”指一九〇六年。吴昌硕节临石鼓文，把原先刻在石上的文字写成了眼前这一轴浓墨。",
    "zhao-zhi-qian-five": "一轴五个大字，两轴连装裱高二米三五。站在中间读完一联，再看看字身两侧留出多宽的空白。",
    "bi-luo-bei": "拓片上部有一道横贯字列的白色缺口。沿着缺口上下对读，可以看出这几列篆字原本怎样相接。",
    "mao-gong-ding": "鼎内的铭文分成两片弧形拓印。沿着一侧的字列向外缘看，各列也随弯曲的器面变换方向。",
    "tian-fa-shen-chen": "三张拓影分段保存了吴地这座刻石的文字。顺着横长的拓面读过去，留意相邻几行字的宽窄。",
    "wu-rang-zhi-five": "吴让之把五个篆字写在不足一米高的书心上。左右交替看两轴同一高度的字，比较弯折处怎样收笔。",
    "wu-rang-zhi-nan-shan": "《诗经·南山有台》的字行分写在四轴上。由右向左一轴轴看，读到每道纸缝，行气便有一次停顿。",
    "xu-san-geng-seven": "每轴宽不到二十厘米，却纵排七个篆字。可从顶端读到轴尾，看徐三庚怎样在窄幅里留出字间的空白。",
    "li-cao-quan": "这幅碑阳拓纸上，一道斜痕横过整齐的字列。靠近挑一个字，顺着横画看它怎样向左右舒展。",
    "li-li-qi": "同张拓纸收进了碑阳和左侧的刻文。先看两部分字列如何排在一起，再细看一个隶字的横画伸出多远。",
    "li-shi-chen": "这张碑阳拓纸下半部斑驳，上方字列较清楚。从上往下追一列，看看哪些笔画到了斑驳处仍可辨认。",
    "li-yi-ying": "拓面右上方的字列排得分明，左下方渐多斑白。可从清楚的一行读起，看横画怎样撑开字形。",
    "li-xi-xia": "正幅拓纸左边还伸出一截文字。顺着这个转折看刻文占了怎样一块岩面，续图里还可看到碑侧的瑞兽。",
    "li-he-shao-ji": "“以俟知奥”四字横铺在一张纸上。从右端的“以”字一路读到“奥”，再往左就是窄窄的署款。",
    "li-kong-zhou": "这里是孔宙碑正面的第一幅拓纸。留意下缘的浅色斑驳，再往上找一列尚清楚的字，辨认横画的收笔。",
    "li-yu-yue": "俞樾把《西狭颂》的刻文写进一幅仅三十二厘米宽的立轴。看看同一篇文字上了窄纸以后怎样换行。",
    "li-zheng-fu": "郑簠用隶书抄写朱熹的《卜居》。先认出高幅上从顶到底的字列，再挑一字，看它的横画怎样向两边打开。",
    "li-gui-fu": "桂馥将十个字分写在两轴上。挑一对左右相望的字，既看笔画的粗细，也看中间隔着怎样的留白。",
    "li-heng-fang": "展位取《衡方碑》碑文拓本的第二幅。选一行从上往下读，看白字在哪些地方从斑驳的墨色里显出来。",
    "li-hua-shan": "这一张华山庙碑拓片的右侧有大片白色残缺。从完整处沿一行读过去，很容易找到字列中断的位置。",
    "li-jin-nong": "金农笔下的宽横在相邻字间留出大小不同的空隙。看完几行《相鹤经》，再沿纸边寻找他的署款。",
    "li-shi-tai": "四张实景照片可以换着看。先找碑身落在石台上的位置，再往上看长长的石板怎样在亭中竖起。",
    "li-yi-bing-shou": "上下联并排，每一边都只有五个字。把目光从右轴平移到左轴，对看同一高度上两字的横画。",
    "yan-ta": "褚遂良所书碑文在拓册里成了对开的两页。从右上“盖闻二仪”起读，可以顺着字列一路读到左页。",
    "duo-bao": "颜真卿的楷书在这一张墨拓上排得很密。站远看整齐的纵列，再靠近一行，看相邻横画之间有多大间隙。",
    "jiu-cheng": "这是宋拓册的第四开。找到右页“皇帝”一列，再看字的中轴怎样立在界栏之间，左右各余多少空白。",
    "zhi-yong": "智永的真书和草书排在同一叶拓纸上。对看相邻字列，一边笔画分明，可沿另一边的笔势找出省写的地方。",
    "xuan-shi-biao-daguan": "这篇表文传统上归于钟繇，宋拓《大观帖》将它收在两开之间。由第五开起读，第六开右页以“故不自拜表”作结。",
    "hua-du": "宋拓册第二开保留了两页之间的中缝。先找两边黑色拓纸的边缘，再数一数每页正文分成几列。",
    "xuan-mi": "这张小楷拓纸只有十厘米宽，一眼就能看全右叶。凑近一列细读，再看柳公权怎样在窄幅里排下密密的字。",
    "miao-yan": "牟巘撰文、赵孟頫书写的这卷碑记，由卷首大字引入字形较小的楷书。向左读时留意两种字号如何交接。",
    "shen-ce": "柳公权所书碑文由宋拓上册传下。眼前这一叶从右上“我国”二字读起，翻到下一叶还可接着读。",
    "dan-ba": "这篇碑文在纸上足有五米六三长。从卷首篆额沿一行行楷书向左走，走到卷末才能找到赵孟頫的署日。",
    "dao-yin": "欧阳通的碑文后来拓成了册页。明拓第三开保留了装裱，顺着中缝两旁的纸边，可以辨出两页各自的字列。",
    "huang-fu": "第三开右叶留下欧阳询的碑字。看看上下字之间的距离，再看横画如何伸向相邻的竖列。",
    "jian-ji-zhi": "这件小楷传统上归于钟繇。第一开右叶的深色拓纸上，除了细小的白色字行，还能找到几方钤印。",
    "kong-miao": "虞世南的碑文在这册宋拓里分成一开开双页。第三开的两块黑色拓面之间留着纸缝，可对看缝两侧的字形。",
    "le-yi": "传为王羲之的小楷，在这张宋拓册页上排成一列列细字。右下斜边切进行列，沿白字往上看，还能辨出每行之间的空隙。",
    "luoshen-13": "这张宋拓小叶所传的是王献之小楷。拓面斑驳，右侧仍可辨几列瘦长白字。挑一行细看，字的转折和石面的残痕彼此错开。",
    "qing-jing": "文徵明的小楷经文在左，右页是朱线描出的坐像。从册页中缝望向两边，一边密排细字，一边只用几根线条勾出衣褶。",
    "shi-ping": "《始平公造像记》的字落在一格格方界内。找一处横竖相接的折角，再看相邻两字怎样把同样大的方格填出疏密。",
    "yan-miao": "这开《颜氏家庙碑》左右各排两列大字。隔着册缝对看“义”与“罪”，白色笔画几乎撑到拓纸两边。",
    "yuan-ju": "墓志的文字面近方形。由上缘向下找一条整行，再横着看相邻几行，会发现这么多细字如何排满一块石面。",
    "zheng-wen": "第四开左叶只容下两列大字。先辨右列“事安东”的外形，再沿转折处看白色字口怎样被石面的斑点打断。",
    "zui-weng": "文徵明把《醉翁亭记》写在狭长的一幅纸上。稍退一步看齐整的长行，再到纸边找一列读下去，看每字之间留了多大空隙。",
    "huairen-shengjiao": "右叶署着怀仁集王羲之书的来历，左叶从“盖闻二仪”起。沿第一行往下读，看采自不同书迹的字怎样接成一篇序文。",
    "lanting-shenlong": "神龙本是唐人摹写的《兰亭序》，传统归于冯承素。顺着墨迹找几个“之”字，对照这些字落在各自行里时的长短与欹正。",
    "lanting-dingwu": "定武本从刻石传拓。右边的题签之后，文字进入深色拓面。把目光停在一处磨损的字口，可与神龙本纸上的墨线对看。",
    "jizhi": "颜真卿的祭稿保留了改字时落下的墨。从右向左读，找到一处涂抹，再看旁边补写的字怎样挤进原来的行列。",
    "boyuan": "王珣这通信札只有五行，纸宽约十七厘米。右首墨迹较重，往左有的字提笔断开，有的接出细线，一眼就能对读。",
    "jiuhua": "杨凝式这通信札传入清刻《三希堂法帖》。右叶“昼寝乍兴”开头，左叶收在“七月十一日凝式状”，一开便可读完。",
    "mengzhao": "相传柳公权书，也有宋人据《翰林帖》大意写成的说法。两侧纸缝之间，看看浓黑的起笔与相邻几行回旋的细线。",
    "zhanghan": "从右首“张翰字季鹰”往下读，密排的字行一直伸到纸的下缘。左侧还留着红印的一角，可以辨认这幅书写纸的边界。",
    "shusu": "米芾把诗写在蜀地织成的绫上。从《拟古》的题名往左读，看看绫上的细栏线怎样衬出笔画的倾侧与出锋。",
    "songfeng": "黄庭坚这卷《松风阁诗》长逾两米。顺着斜出的长画看到下一行，再退开看整卷，纸上的倾侧彼此呼应。",
    "tumu": "李建中这通信札右边写得较密，写到左边留下大片空处。沿行尾看过去，长短不齐的字行在纸边前自然收住。",
    "he-shaoji-couplet": "眼前右轴自上而下写“老竹亭间生静趣”。合看左轴“初兰天气得春阴”，对照两边各七个字的位置与间距。",
    "kuaixue": "右开这通信札据传为王羲之书，今见传世摹本。找到“快雪时晴”四字，沿这一短行往下读，再看末尾“山阴张侯”。",
    "wangduo-qingliang": "王铎在三米半高的书心上写《清凉山诗》。先抬头看第一行，从高处一路向下读到纸脚，再退步看满轴墨色的轻重。",
    "wuju-letter": "“急足回，收书”从右半开起笔。对开合读才到吴琚的署名和信末。翻到左半，看看这封信最后交代了什么。",
    "zhengzuo": "颜真卿的行书在墨拓上成了白字。这张一米多宽的拓纸上下排成两段，凑近找一行，看相连的笔画怎样穿过黑地。",
    "dong-songmasters": "董其昌此卷节临苏、黄、米、蔡。眼前从“圣主忧民未解颜”读起，是临苏轼的一段。卷后还能找到董其昌自己的落款。",
    "hanshan-pang": "“我见黄河水”一行以大字落在卷首。留意黄庭坚写“水”时伸出的笔画，再往左读，看行间给这些长笔留了多少空处。",
    "liu-yong-xingshu": "刘墉在这册里写苏轼的望湖楼、望海楼诗。先看《望湖楼醉书五绝》怎样排在一页里，再翻到下一首，比较用墨的浓淡。",
    "liuzhongshi": "颜真卿这通信札从“近闻刘中使至瀛州”写到“足慰也”。在蓝色书写纸上，顺着报信的语气，看几个字怎样一笔相连。",
    "pingan-heru-fengju": "《平安》《何如》《奉橘》三通信札合在同一卷传世摹本里。沿卷寻找各帖收尾，信纸的接缝和钤印也随之换了位置。",
    "su-qianchibi": "苏轼此卷卷首三十六字由文徵明补书。沿“诵明月之诗”向左展卷，可以并看补字、项元汴的小字说明及苏轼原书。",
    "huaisu-zixutie": "展卷从“怀素家长沙”起，右侧还能看见隔水和朱印。顺着细线的回环往左读，到大历丁巳纪年处，才转入后人的题跋。",
    "zhang-xu-gushi-sitie-detail": "传张旭写在五色笺上的四首诗，从右往左展开。顺着纸色交界追踪草书长线，先读庾信两首《步虚词》，再读谢灵运两篇赞。",
    "wang-xianzhi-zhongqiu": "相传王献之书，今本多被认为是米芾所临。几行浓墨挤在短纸上，盯住行间回折的笔锋，能看到上一个字怎样带出下一个。",
    "zhang-zhi-guanjuntie": "传张芝《冠军帖》在这一开里从“知汝殊愁”写到“潜不可耳”。留意拓纸最左一端，那里已经接入了另一通《终年帖》。",
    "wang-xizhi-shiqitie": "旧拓《十七帖》把多通信札收进一册。先找开头“十七”二字，再翻到《服食帖》与《彼土帖》，比较几通信的起笔。",
    "huang-tingjian-zhushangzuo": "黄庭坚把九十二行草书铺在七米多的手卷上。沿案走到中段再回头，方才挨着细读的字已经连成一大片起伏的墨迹。",
    "sun-shupu": "从孙过庭自题的“书谱卷上”向左展读，跟着一行行草字走，到“垂拱三年写记”收笔。",
    "lu-ji-pingfu": "这件传为陆机的早期书迹保存在一张泛黄的纸上。留意笔画边缘的干涩与断续，字形的外轮廓仍可沿着墨色辨出。",
    "dong-qichang-caoshi": "董其昌的草书从轴上方展开，两列之间露出一条宽宽的纸地。顺着一行往下看，笔画有时牵连，有时轻轻断开。",
    "suojing-yueyitie": "索靖《月仪帖》依月份排下去。由开篇双页往后读，前九开从正月到十二月。第十开另起唐无名氏的《月仪》。",
    "tu-long-shanjushi": "屠隆的诗沿狭长立轴分行写下。目光从右侧较重的墨笔挪向左方细小的款字，看看转折的粗细怎样改变全轴的轻重。",
    "wang-duo-caozhongtang": "王铎这幅中堂的书心高一米七余。沿右侧浓重的大字向下读，再回看左边渐细的款字，整轴墨色的轻重在这两处尤其分明。",
    "wang-shu-lin-shiqitie": "王澍在一七二六年临写《十七帖》。右边临文较大，旁边自题的字细小。对着旧拓看同样的字在墨笔下如何起落。",
    "wang-xizhi-yuanhuantie": "这封信靠双钩廓填传了下来，摹者先勾字的轮廓，再填入墨色。沿一处细笔和粗笔的连接看，还能读出原先的运笔方向。",
    "xianyu-qi-jue": "鲜于枢把两首七言绝句写在同一张纸上。沿相邻两列追一追细长的牵丝，再找一处笔锋离纸后重新起笔的地方。",
    "xu-wei-qiuxing": "徐渭用草书写杜甫《秋兴八首》。这张是正文首幅，从“玉露凋伤枫树林”起，草字的大小、轻重随诗句向左铺开。",
    "zhao-mengfu-qianziwen": "赵孟頫这册《千字文》写于一三二一年。第一幅纸宽仅十三点七厘米，右起“千字文”题名，随后就是“天地玄黄”。",
    "huaisu-xiaocao": "对着“天地玄黄”看，怀素的小草在相连的字间仍留下细密的空处。循《经训堂法帖》翻到本帖末幅，还能读到纪年款。",
    "huang-tingjian-libai-shi": "黄庭坚这卷李白诗的前八十字已缺。眼前从“迢迢访仙城”附近读起，在相邻几行之间看长线怎样回转，又在哪处突然收住。",
    "huangxiang-jijiuzhang": "右叶还留着前帖，左叶才有“吴皇象书”的小字。从这里顺读“急就奇觚与众异”，再往后翻，可以读到“长乐无极老复丁”。"
  };

  const relatedShows={
    timeline:{"san-shi-pan":"qin-han",yishan:"qin-han",shimen:"qin-han","xuan-shi-biao-daguan":"wei-sui","zhi-yong":"tang",jiuhua:"wang-lineage",hanshi:"song","dan-ba":"yuan",zhu:"ming","wu-chang-shuo-lin-shi-gu":"qing"},
    "five-scripts":{"yishan":"seal","li-li-qi":"clerical","jiu-cheng":"regular","hanshi":"running","zhu":"cursive"}
  };
  for(const show of shows) for(const stop of show.stops) stop.related=relatedShows[show.id]?.[stop.id];
  window.MuseumCatalog = { shows, notes, introductions, references };
})();
