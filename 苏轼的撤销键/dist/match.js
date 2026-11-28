"use strict";

const glyphs = {
  bing: ["病", "何殊□少年", "「病」是苏轼在「少」旁边补写的字。"],
  yu: ["雨", "「小屋」前点去的字", "这是「小屋」前被墨点删去的「雨」。"],
  zi: ["子", "「少年」后点去的字", "「子」右边有删字的墨点。"],
  nian: ["年", "□□欲惜春", "「年」下方的重文符号让这个字读两遍。"],
  qi: ["起", "死灰吹不□", "「起」要换到左边一列的上方接读。"],
  zhi: ["之", "山阴□兰亭", "这一个「之」出自文徵明写的《兰亭叙》。"],
  shi: ["十", "《十七帖》首札第一字", "首札以「十七日先书」开头。这个「十」见于国立故宫所藏拓本。"],
  "qi-seven": ["七", "《十七帖》首札第二字", "「七」排在「十」的下方，接着读「日」。"],
};

function character(id, inContext = false) {
  const [glyph, context, note] = glyphs[id];
  return { image: `trace/${id}.webp`, label: inContext ? context : glyph, note };
}

const decks = [
  {
    title: "苏轼改过的三个字",
    rule: "练习把《寒食帖》的三个字形和今字配起来。",
    pairs: ["bing", "yu", "zi"].map((id) => character(id)),
  },
  {
    title: "哪一笔拉得长？",
    rule: "留意长竖、转折和向外伸出的笔画，再找今字。",
    pairs: ["nian", "qi", "shi", "qi-seven"].map((id) => character(id)),
  },
  {
    title: "把字放回寒食诗",
    rule: "一张是局部字形，一张是它所在的诗句或改字线索。",
    pairs: ["bing", "yu", "zi", "nian", "qi"].map((id) => character(id, true)),
  },
  {
    title: "兰亭与一封短札",
    rule: "从文徵明的行书读到《十七帖》拓本，辨认三个字在原文里的位置。",
    pairs: ["zhi", "shi", "qi-seven"].map((id) => character(id, true)),
  },
  {
    title: "卷首、卷末与题跋",
    rule: "把《寒食帖》的三个局部放回各自的位置，留意诗末题署以及黄庭坚的字。",
    pairs: [
      { image: "collection/hanshi-opening.webp", label: "苏轼两首诗的卷首", note: "卷首写到「自我来黄州」，旁边可看到收藏印。" },
      { image: "collection/hanshi-ending.webp", label: "苏轼第二首诗的结尾", note: "「死灰吹不起」之后，另列写着「右黄州寒食二首」。" },
      { image: "collection/huang-postscript.webp", label: "黄庭坚题跋的开头", note: "黄庭坚从「东坡此诗似李太白」起笔，先评诗再评书。" },
    ],
  },
  {
    title: "墨迹与拓本",
    rule: "找出四张馆藏图的题签。观察纸上墨字、拓本的深浅和册面纹样。",
    pairs: [
      { image: "collection/lanting.webp", label: "文徵明《兰亭叙》卷首", note: "图中是文徵明 1558 年所书的纸本行书。" },
      { image: "collection/shiqi.webp", label: "国立故宫藏《十七帖》首札", note: "首札所见为传世草书拓本，源自王羲之的书信。" },
      { image: "collection/shupu.webp", label: "孙过庭《书谱》题首", note: "这一件的题首可见「书谱卷上」和孙过庭的名字。" },
      { image: "collection/met-shiqi-cover.webp", label: "大都会藏拓本册面", note: "这一张是大都会艺术博物馆藏另一拓本的册面。" },
    ],
  },
  {
    title: "原文字形混合局",
    rule: "混合六种字形。配对时要回想它们从哪一句出现。",
    pairs: ["bing", "nian", "qi", "zhi", "shi", "qi-seven"].map((id) => character(id, true)),
  },
  {
    title: "闭卷八字",
    rule: "一次记住八组字形与今字。从任意一张开始翻，看看能否少走几步。",
    pairs: Object.keys(glyphs).map((id) => character(id)),
  },
];

const storage = window.archiveProgress;
const saved = storage.get("match");
const boards = saved.boards || {};
const completed = new Set(Array.isArray(saved.done) ? saved.done : []);
const levelNav = document.querySelector("#match-levels");
const levelTitle = document.querySelector("#match-title");
const rule = document.querySelector("#match-rule");
const tally = document.querySelector("#match-tally");
const count = document.querySelector("#match-count");
const grid = document.querySelector("#match-deck");
const feedback = document.querySelector("#match-feedback");
const pairNote = document.querySelector("#match-note");
const next = document.querySelector("#match-next");
let level = 0;
let showing = [];
let timer = 0;
let board;
let controls = [];

function newBoard(total) {
  const order = Array.from({ length: total * 2 }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [order[index], order[target]] = [order[target], order[index]];
  }
  return { order, paired: [], moves: 0 };
}

function persist() {
  storage.set("match", { level, boards, done: [...completed], completed: completed.size });
}

function speech(text) {
  feedback.textContent = text;
}

function updateScore() {
  const deck = decks[level];
  count.textContent = `已配 ${board.paired.length} / ${deck.pairs.length} 对 · 尝试 ${board.moves} 次`;
  tally.textContent = `完成 ${completed.size} / ${decks.length} 局`;
  const done = board.paired.length === deck.pairs.length;
  next.hidden = !done;
  next.textContent = level === decks.length - 1 ? "回到第一局" : "下一局 →";
  controls.forEach((control, index) => {
    control.setAttribute("aria-pressed", String(index === level));
    control.classList.toggle("is-done", completed.has(index));
  });
}

function paintCard(button, position) {
  const card = board.order[position];
  const id = Math.floor(card / 2);
  const pair = decks[level].pairs[id];
  const settled = board.paired.includes(id);
  const visible = settled || showing.includes(position);
  button.replaceChildren();
  button.className = `match-card ${settled ? "is-paired" : visible ? "is-open" : "is-closed"}`;
  button.disabled = settled;
  if (!visible) {
    button.textContent = position + 1;
    button.setAttribute("aria-label", `第 ${position + 1} 张，未翻开`);
    return;
  }
  if (card % 2 === 0) {
    const image = document.createElement("img");
    image.src = `assets/${pair.image}`;
    image.alt = "馆藏墨迹局部";
    button.append(image);
    button.setAttribute("aria-label", `第 ${position + 1} 张，原帖图${settled ? "，配对完成" : ""}`);
    return;
  }
  const label = document.createElement("span");
  label.className = `match-label${pair.label.length === 1 ? " glyph" : ""}`;
  label.textContent = pair.label;
  button.append(label);
  button.setAttribute("aria-label", `第 ${position + 1} 张，${pair.label}${settled ? "，配对完成" : ""}`);
}

function paintCards() {
  [...grid.children].forEach(paintCard);
  updateScore();
}

function flip(position) {
  if (showing.length === 2 || showing.includes(position)) return;
  showing.push(position);
  paintCards();
  if (showing.length === 1) {
    speech("再翻一张，与这一张配对。");
    return;
  }
  board.moves += 1;
  const [first, second] = showing.map((index) => Math.floor(board.order[index] / 2));
  if (first === second) {
    board.paired.push(first);
    showing = [];
    pairNote.textContent = decks[level].pairs[first].note;
    pairNote.hidden = false;
    const done = board.paired.length === decks[level].pairs.length;
    if (done) completed.add(level);
    speech(done ? `全部配好了，用了 ${board.moves} 次。` : "配成一对了。");
    paintCards();
  } else {
    pairNote.hidden = true;
    speech("这两张没有配上。");
    timer = window.setTimeout(() => {
      showing = [];
      paintCards();
      speech("再找一对。");
    }, 850);
  }
  updateScore();
  persist();
}

function openLevel(index, focus = false) {
  window.clearTimeout(timer);
  level = index;
  showing = [];
  pairNote.hidden = true;
  const deck = decks[level];
  board = boards[level] ||= newBoard(deck.pairs.length);
  levelTitle.textContent = deck.title;
  rule.textContent = deck.rule;
  grid.replaceChildren();
  board.order.forEach((_, position) => {
    const card = document.createElement("button");
    card.type = "button";
    card.addEventListener("click", () => flip(position));
    grid.append(card);
  });
  speech(board.paired.length === deck.pairs.length ? "这一局已完成。可以洗牌重来。" : "翻两张牌看看。");
  paintCards();
  persist();
  if (focus) levelTitle.focus({ preventScroll: true });
}

controls = decks.map((deck, index) => {
  const control = document.createElement("button");
  control.type = "button";
  control.className = "button";
  control.setAttribute("aria-label", `第 ${index + 1} 局，${deck.title}`);
  control.textContent = index + 1;
  control.addEventListener("click", () => openLevel(index, true));
  levelNav.append(control);
  return control;
});
document.querySelector("#match-reset").addEventListener("click", () => {
  delete boards[level];
  openLevel(level);
});
next.addEventListener("click", () => openLevel((level + 1) % decks.length, true));
openLevel(Number.isInteger(saved.level) && saved.level >= 0 && saved.level < decks.length ? saved.level : 0);
