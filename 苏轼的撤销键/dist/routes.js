"use strict";

const routes = window.inkRoutes;
const progress = window.archiveProgress;
const saved = progress.get("routes");
const visits = saved.visits || {};
const completed = new Set(Array.isArray(saved.done) ? saved.done : []);
const choices = document.querySelector("#route-levels");
const title = document.querySelector("#route-title");
const intro = document.querySelector("#route-intro");
const photo = document.querySelector("#route-photo");
const image = document.querySelector("#route-image");
const hotspots = document.querySelector("#route-points");
const trails = document.querySelector("#route-trails");
const reader = document.querySelector("#route-reading");
const source = document.querySelector("#route-source");
const note = document.querySelector("#route-note");
const tally = document.querySelector("#route-tally");
const feedback = document.querySelector("#route-feedback");
const hint = document.querySelector("#route-hint");
const next = document.querySelector("#route-next");
let selection = 0;
let step = 0;
let hintVisible = false;

function save() {
  visits[routes[selection].id] = step;
  progress.set("routes", { selection, visits, done: [...completed], completed: completed.size });
}

function drawPath(route) {
  trails.replaceChildren();
  for (let index = 1; index < step; index += 1) {
    const from = route.points[index - 1];
    const to = route.points[index];
    const horizontal = to.x - from.x;
    const vertical = (to.y - from.y) * route.height / route.width;
    const line = document.createElement("span");
    line.style.left = `${from.x * 100}%`;
    line.style.top = `${from.y * 100}%`;
    line.style.width = `${Math.hypot(horizontal, vertical) * 100}%`;
    line.style.transform = `rotate(${Math.atan2(vertical, horizontal)}rad)`;
    trails.append(line);
  }
}

function positionLetterMap(route) {
  const indexed = route.points.map((point, index) => ({ ...point, index }));
  indexed.sort((left, right) => left.x - right.x || left.y - right.y);
  return new Map(indexed.map((point, index) => [point.index, String.fromCharCode(65 + index)]));
}

function showPoints(route) {
  const letters = positionLetterMap(route);
  for (const marker of hotspots.children) {
    const index = Number(marker.dataset.index);
    const visited = index < step;
    const letter = letters.get(index);
    marker.querySelector("span").textContent = visited ? index + 1 : letter;
    marker.classList.toggle("is-visited", visited);
    marker.classList.toggle("is-hint", hintVisible && index === step);
    marker.disabled = visited;
    marker.setAttribute("aria-label", visited ? `原帖标记 ${letter}，已读第 ${index + 1} 处` : `原帖标记 ${letter}`);
  }
}

function paint() {
  const route = routes[selection];
  drawPath(route);
  showPoints(route);
  const lines = route.points.slice(0, step).map((point) => {
    const line = document.createElement("li");
    line.textContent = point.text;
    return line;
  });
  reader.replaceChildren(...lines);
  const finished = step === route.points.length;
  note.hidden = !finished;
  note.textContent = route.note;
  hint.disabled = finished;
  next.hidden = !finished;
  next.textContent = selection === routes.length - 1 ? "回到第一段" : "读下一段 →";
  tally.textContent = `完成 ${completed.size} / ${routes.length} 段`;
  [...choices.children].forEach((choice, index) => {
    choice.setAttribute("aria-pressed", String(index === selection));
    choice.classList.toggle("is-done", completed.has(routes[index].id));
  });
}

function readPoint(index) {
  const route = routes[selection];
  if (index !== step) {
    feedback.textContent = step ? "原文还没读到这里。试着从刚读到的地方往下找。" : "先找原文的第一处。";
    return;
  }
  step += 1;
  hintVisible = false;
  if (step === route.points.length) {
    completed.add(route.id);
    feedback.textContent = "这一段读完了。下方可以看到整段释文。";
  } else {
    feedback.textContent = `读到「${route.points[index].text}」。接着找下一处。`;
  }
  paint();
  save();
}

function openRoute(index, moveFocus = false) {
  selection = index;
  hintVisible = false;
  const route = routes[index];
  step = Math.min(route.points.length, Math.max(0, Number(visits[route.id]) || 0));
  photo.style.aspectRatio = `${route.width} / ${route.height}`;
  photo.style.maxWidth = `${Math.round(650 * route.width / route.height)}px`;
  image.src = `assets/${route.image}`;
  image.alt = `${route.title}，馆藏图像局部`;
  title.textContent = route.title;
  intro.textContent = route.intro;
  source.href = route.source.url;
  source.textContent = route.source.label;
  hotspots.replaceChildren();
  const slots = positionLetterMap(route);
  [...slots.keys()].forEach((position) => {
    const point = route.points[position];
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "route-point";
    marker.dataset.index = position;
    marker.style.left = `${point.x * 100}%`;
    marker.style.top = `${point.y * 100}%`;
    marker.append(document.createElement("span"));
    marker.addEventListener("click", () => readPoint(position));
    hotspots.append(marker);
  });
  feedback.textContent = step === route.points.length ? "这一段已读完，可以重新走一遍。" : "在原帖上找出接下来要读的标记。";
  paint();
  save();
  if (moveFocus) {
    window.scrollTo(0, 0);
    title.focus({ preventScroll: true });
  }
}

routes.forEach((route, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "button";
  button.textContent = index + 1;
  button.setAttribute("aria-label", `第 ${index + 1} 段，${route.title}`);
  button.addEventListener("click", () => openRoute(index, true));
  choices.append(button);
});
hint.addEventListener("click", () => {
  hintVisible = true;
  const letter = positionLetterMap(routes[selection]).get(step);
  feedback.textContent = `下一处是标记 ${letter}。黄色轮廓已经圈出来了。`;
  showPoints(routes[selection]);
});
document.querySelector("#route-reset").addEventListener("click", () => {
  visits[routes[selection].id] = 0;
  openRoute(selection);
});
next.addEventListener("click", () => openRoute((selection + 1) % routes.length, true));
openRoute(Number.isInteger(saved.selection) && saved.selection >= 0 && saved.selection < routes.length ? saved.selection : 0);
