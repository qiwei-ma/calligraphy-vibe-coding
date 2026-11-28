"use strict";

const rounds = [
  {
    image: "assets/bing.webp",
    width: 1120,
    height: 760,
    question: "哪个字是后来补上的？",
    prompt: "点选原帖上的一处标记。",
    glyph: "病",
    title: "「病」是旁边补上的",
    note: "苏轼在「少」字右边补了一个小小的「病」。这一句读作「何殊病少年」。",
    options: [
      { x: 0.3482, y: 0.3513, side: "left" },
      { x: 0.5027, y: 0.7303, side: "right" },
      { x: 0.6589, y: 0.5039, side: "right" },
    ],
    answer: 1,
    focus: { x: 0.504, y: 0.725, width: 0.108, height: 0.162, zoom: 1.84 },
  },
  {
    image: "assets/yu.webp",
    width: 1120,
    height: 760,
    question: "哪个字被苏轼点去了？",
    prompt: "三个选项中，哪个字旁边有删字的墨点？",
    glyph: "雨",
    title: "多写的「雨」被墨点删去",
    note: "「雨」右边的一列墨点表示删去。略过这个字，「雨势来不已」就接到「小屋如渔舟」。",
    options: [
      { x: 0.2732, y: 0.5987, side: "left", offset: 38 },
      { x: 0.5759, y: 0.4171, side: "right" },
      { x: 0.325, y: 0.3566, side: "left", offset: 44 },
    ],
    answer: 2,
    focus: { x: 0.302, y: 0.337, width: 0.242, height: 0.254, zoom: 1.55 },
  },
  {
    image: "assets/zi.webp",
    width: 1120,
    height: 760,
    question: "「少年」后删了哪个字？",
    prompt: "这一处也有删字的墨点，找找看。",
    glyph: "子",
    title: "「子」也被点去了",
    note: "「年」下面的「子」带有删字的墨点。读完「何殊病少年」，接着读「病起头已白」。",
    options: [
      { x: 0.4071, y: 0.1711, side: "left" },
      { x: 0.4295, y: 0.4803, side: "left", offset: 33 },
      { x: 0.6321, y: 0.5632, side: "right" },
    ],
    answer: 1,
    focus: { x: 0.425, y: 0.475, width: 0.119, height: 0.235, zoom: 1.68 },
  },
  {
    image: "assets/nian.webp",
    width: 1120,
    height: 760,
    question: "哪里提示「年」要读两遍？",
    prompt: "找一找，哪个标记指向「年」下面的小记号？",
    glyph: "年",
    title: "一个「年」，读两遍",
    note: "「年」字长竖下的小记号叫重文符号，表示把这个字再读一次。这一句读作「年年欲惜春」。",
    options: [
      { x: 0.6473, y: 0.2697, side: "right" },
      { x: 0.3348, y: 0.7224, side: "right" },
      { x: 0.6723, y: 0.5329, side: "right" },
    ],
    answer: 1,
    focus: { x: 0.336, y: 0.720, width: 0.086, height: 0.108, zoom: 1.8 },
  },
  {
    image: "assets/qi.webp",
    width: 1120,
    height: 952,
    question: "最后一个字去哪了？",
    prompt: "读到列底的「不」，接着该读哪一处？",
    revealPrompt: "先读虚线框的「不」，再接实线框的「起」。",
    glyph: "起",
    title: "换到左边一列，接着读「起」",
    note: "「不」在这一列的底部。「起」另写在左边一列的上方，接起来就是「死灰吹不起」。",
    options: [
      { x: 0.2818, y: 0.0877, side: "right", offset: 35 },
      { x: 0.1227, y: 0.1781, side: "right", offset: 34 },
      { x: 0.445, y: 0.0818, side: "right", offset: 35 },
    ],
    answer: 0,
    focus: { x: 0.285, y: 0.0815, width: 0.126, height: 0.116, zoom: 1 },
    origin: { x: 0.419, y: 0.934, width: 0.122, height: 0.101 },
  },
];

const gameplay = document.querySelector("#gameplay");
const stage = document.querySelector("#stage");
const originRing = document.querySelector("#origin-ring");
const image = document.querySelector("#ink-image");
const hotspots = document.querySelector("#hotspots");
const choices = document.querySelector("#choices");
const progress = document.querySelector("#progress");
const progressBars = document.querySelector("#progress-bars");
const bars = rounds.map(() => document.createElement("i"));
progressBars.append(...bars);
const restart = document.querySelector("#restart");
const question = document.querySelector("#question");
const prompt = document.querySelector("#prompt");
const result = document.querySelector("#reveal");
const answerGlyph = document.querySelector("#answer-glyph");
const answerStatus = document.querySelector("#answer-status");
const answerTitle = document.querySelector("#answer-title");
const answerNote = document.querySelector("#answer-note");
const advance = document.querySelector("#advance");
const completion = document.querySelector("#completion");
const completionTitle = document.querySelector("#completion-title");
const score = document.querySelector("#score");
const replay = document.querySelector("#replay");
const upcomingImage = new Image();

let roundIndex = 0;
let answered = false;
let correctCount = 0;

function percent(fraction) {
  return `${fraction * 100}%`;
}

function showRound(index, moveFocus = false) {
  roundIndex = index;
  answered = false;
  const round = rounds[index];

  progress.textContent = `第 ${index + 1} / ${rounds.length} 关`;
  bars.forEach((bar, position) => {
    bar.classList.toggle("is-current", position === index);
    bar.classList.toggle("is-past", position < index);
  });
  question.textContent = round.question;
  prompt.textContent = round.prompt;
  restart.hidden = index === 0;
  gameplay.hidden = false;
  completion.hidden = true;
  result.hidden = true;
  hotspots.hidden = false;
  choices.hidden = false;
  originRing.hidden = true;
  stage.classList.remove("is-revealed");
  stage.style.aspectRatio = `${round.width} / ${round.height}`;
  image.alt = `《寒食帖》墨迹局部，第 ${index + 1} 关`;
  image.src = round.image;
  if (index + 1 < rounds.length) upcomingImage.src = rounds[index + 1].image;

  hotspots.replaceChildren();
  choices.replaceChildren();
  round.options.forEach(({ x, y, side, offset = 26 }, position) => {
    const number = position + 1;
    const hotspot = document.createElement("button");
    const badge = document.createElement("span");
    hotspot.type = "button";
    hotspot.className = "hotspot";
    hotspot.dataset.side = side;
    hotspot.style.setProperty("--badge-shift", `${side === "left" ? -offset : offset}px`);
    hotspot.style.setProperty("--pointer-length", `${offset - 14}px`);
    hotspot.setAttribute("aria-label", `原帖位置 ${number}`);
    hotspot.style.left = percent(x);
    hotspot.style.top = percent(y);
    badge.textContent = number;
    hotspot.append(badge);
    hotspot.addEventListener("click", () => revealAnswer(position));
    hotspots.append(hotspot);

    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "choice";
    choice.textContent = `选 ${number}`;
    choice.addEventListener("click", () => revealAnswer(position));
    choices.append(choice);
  });

  if (moveFocus) {
    question.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function placeRing(element, box, zoom, offsetX, offsetY) {
  element.style.setProperty("--answer-x", percent(offsetX + box.x * zoom));
  element.style.setProperty("--answer-y", percent(offsetY + box.y * zoom));
  element.style.setProperty("--answer-width", percent(box.width * zoom));
  element.style.setProperty("--answer-height", percent(box.height * zoom));
}

function revealAnswer(selection) {
  if (answered) return;
  answered = true;
  const round = rounds[roundIndex];
  const previous = Number(window.archiveProgress.get("cases").completed) || 0;
  window.archiveProgress.set("cases", { completed: Math.max(previous, roundIndex + 1) });
  const { x, y, zoom } = round.focus;
  // Center the mark when possible, while keeping the stage covered by the image.
  const offsetX = Math.max(1 - zoom, Math.min(0, 0.5 - x * zoom));
  const offsetY = Math.max(1 - zoom, Math.min(0, 0.5 - y * zoom));
  stage.style.setProperty("--zoom-x", percent(offsetX));
  stage.style.setProperty("--zoom-y", percent(offsetY));
  stage.style.setProperty("--zoom-scale", zoom);
  placeRing(stage, round.focus, zoom, offsetX, offsetY);
  if (round.origin) {
    placeRing(originRing, round.origin, zoom, offsetX, offsetY);
    originRing.hidden = false;
  }
  stage.classList.add("is-revealed");

  prompt.textContent = round.revealPrompt ?? "放大后的原帖上，红框圈出了这处墨迹。";
  hotspots.hidden = true;
  choices.hidden = true;
  answerGlyph.textContent = round.glyph;
  const correct = selection === round.answer;
  if (correct) correctCount += 1;
  answerStatus.textContent = correct ? "找对了" : `正确位置是 ${round.answer + 1}`;
  answerTitle.textContent = round.title;
  answerNote.textContent = round.note;
  advance.textContent = roundIndex < rounds.length - 1 ? "下一关 →" : "查看通关结果 →";
  restart.hidden = false;
  result.hidden = false;
  answerTitle.focus({ preventScroll: true });
}

function startOver() {
  correctCount = 0;
  showRound(0, true);
}

advance.addEventListener("click", () => {
  if (roundIndex + 1 < rounds.length) {
    showRound(roundIndex + 1, true);
    return;
  }
  score.textContent = `答对 ${correctCount} / ${rounds.length} 题`;
  gameplay.hidden = true;
  completion.hidden = false;
  completionTitle.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
restart.addEventListener("click", startOver);
replay.addEventListener("click", startOver);
showRound(0);
