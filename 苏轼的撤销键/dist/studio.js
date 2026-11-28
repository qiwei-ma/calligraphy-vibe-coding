"use strict";

const catalog = {
  hanshi: { label: "《北宋苏东坡书黄州寒食诗》卷", url: "https://digitalarchive.npm.gov.tw/Collection/Detail?dep=P&id=14714", image: "hanshi-opening.webp" },
  lanting: { label: "《明文徵明书兰亭叙》卷", url: "https://digitalarchive.npm.gov.tw/Collection/Detail/2521?dep=P", image: "lanting.webp" },
  shiqi: { label: "《晋王羲之十七帖》草书拓本（贈帖000036）", url: "https://digitalarchive.npm.gov.tw/Collection/Detail/27663?dep=P", image: "shiqi.webp" },
  shupu: { label: "《唐孙过庭书谱》卷", url: "https://digitalarchive.npm.gov.tw/opendata/Pub/Detail?id=14900&dep=P&mode=full", image: "shupu.webp" },
};

const gallery = [
  ["hanshi", "寒食帖 · 卷首", "hanshi-opening.webp"],
  ["hanshi", "寒食帖 · 改字所在的中段", "hanshi-middle.webp"],
  ["hanshi", "寒食帖 · 第二首诗的结尾", "hanshi-ending.webp"],
  ["hanshi", "黄庭坚跋 · 开头", "huang-postscript.webp"],
  ["hanshi", "黄庭坚跋 · 后半", "hanshi-huang-end.webp"],
  ["lanting", "文徵明《兰亭叙》· 卷首", "lanting.webp"],
  ["shiqi", "十七帖 · 首札", "shiqi.webp"],
  ["shiqi", "十七帖 · 首札双开", "shiqi-spread.webp"],
  ["shupu", "孙过庭《书谱》· 题首", "shupu.webp"],
];

const reading = window.archiveLessons.map((lesson) => ({
  ...lesson,
  type: "reading",
  code: lesson.id === "hanshi-reading" ? "hanshi" : lesson.id,
}));
const modes = new Map([
  ...reading.map((lesson) => [lesson.id, lesson]),
  ["ordering", {
    id: "ordering",
    type: "ordering",
    title: "把散句接回原卷",
    intro: "按原文次序点选纸签。点一下已经放入的纸签，可以把它取出来。",
    questions: window.orderStudies,
  }],
  ["proof", {
    id: "proof",
    type: "proof",
    title: "纸上校勘",
    intro: "先点一种读法，再点带小标签的字。整理后的句子会随选择变化。",
    questions: window.proofStudies,
  }],
]);

const studio = document.querySelector("#studio");
const modeTitle = document.querySelector("#mode-title");
const description = document.querySelector("#mode-description");
const proofActions = {
  keep: "保留",
  include: "补读",
  remove: "点去",
  repeat: "重读",
  join: "接读",
};
let mode;
let cursor = 0;
let results = {};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, handler, className = "") {
  const node = element("button", `button ${className}`.trim(), label);
  node.type = "button";
  node.addEventListener("click", handler);
  return node;
}

function link(label, href, className) {
  const node = element("a", className, label);
  node.href = href;
  return node;
}

function sourceLink(source) {
  const node = link(source.label, source.url, "quiet-link");
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}

function figure(path, title, source) {
  const node = element("figure");
  const img = element("img");
  img.src = path;
  img.alt = title;
  img.loading = "lazy";
  const caption = element("figcaption");
  caption.append(document.createTextNode(`${title} · `), sourceLink(source));
  node.append(img, caption);
  return node;
}

function evidence(path, title, source, label = "查看原帖片段") {
  const details = element("details", "evidence-gallery");
  details.append(element("summary", "", label), figure(path, title, source));
  return details;
}

function resultPanel(heading, explanation, suffix) {
  const panel = element("div", "panel answer-result");
  panel.setAttribute("role", "status");
  panel.append(element("h3", "", heading), element("p", "", explanation));
  if (suffix) panel.append(element("p", "kicker", suffix));
  return panel;
}

function save() {
  window.archiveProgress.set(mode.id, {
    cursor,
    results,
    completed: Object.keys(results).length,
  });
}

function record(outcome) {
  results[cursor] = outcome;
  save();
  renderQuestion();
}

function chooseItem(index) {
  cursor = index;
  save();
  renderQuestion();
  window.scrollTo(0, 0);
}

function goNext() {
  const n = mode.questions.length;
  for (let step = 1; step <= n; step += 1) {
    const index = (cursor + step) % n;
    if (!results[index]) {
      chooseItem(index);
      return;
    }
  }
  renderCompletion();
}

function questionMenu() {
  const menu = element("nav", "challenge-list");
  menu.setAttribute("aria-label", "选择题目");
  for (let index = 0; index < mode.questions.length; index += 1) {
    const item = button(String(index + 1), () => chooseItem(index), results[index] ? "is-done" : "");
    item.setAttribute("aria-pressed", String(index === cursor));
    item.setAttribute("aria-label", `第 ${index + 1} 题${results[index] ? "，已完成" : ""}`);
    menu.append(item);
  }
  return menu;
}

function appendNext(body) {
  const actions = element("div", "actions");
  actions.append(link("换玩法", "index.html#choose", "button"));
  const finished = Object.keys(results).length === mode.questions.length;
  actions.append(button(finished ? "查看本章结果 →" : "下一题 →", goNext, "primary"));
  body.append(actions);
}

function readingArt(question) {
  if (question.source?.url.startsWith("https://www.metmuseum.org/")) {
    return evidence("assets/collection/met-shiqi-cover.webp", "大都会藏拓本册面 · 公有领域", question.source, "查看这一藏本的册面");
  }
  const code = mode.code;
  const source = catalog[code];
  const file = question.image || (code === "hanshi"
    ? (cursor < 3 ? "hanshi-opening.webp" : cursor < 8 ? "hanshi-ending.webp" : "huang-postscript.webp")
    : source.image);
  const label = code === "shiqi" ? "查看同册首札参考图" : "查看本卷参考图";
  return evidence(`assets/collection/${file}`, `${source.label}局部`, source, label);
}

function renderReading(body, question, outcome) {
  const list = element("div", "answer-list");
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "选择读法");
  question.options.forEach((option, index) => {
    const item = button(option, () => record({ correct: index === question.answer, selected: index }), "answer");
    if (outcome) {
      item.disabled = true;
      item.classList.toggle("is-correct", index === question.answer);
      item.classList.toggle("is-chosen", index === outcome.selected);
    }
    list.append(item);
  });
  body.append(list);
  if (outcome) {
    const heading = outcome.correct ? "读对了" : `更合适的读法是「${question.options[question.answer]}」`;
    const panel = resultPanel(heading, question.explanation);
    panel.append(sourceLink(question.source || mode.source));
    body.append(panel);
  }
  body.append(readingArt(question));
  if (outcome) appendNext(body);
}

function shuffledPhrases(length, questionIndex) {
  const indices = Array.from({ length }, (_, index) => index);
  let seed = (questionIndex + 1) * 83;
  for (let slot = length - 1; slot > 0; slot -= 1) {
    seed = (seed * 43 + 19) % 997;
    const other = seed % (slot + 1);
    [indices[slot], indices[other]] = [indices[other], indices[slot]];
  }
  return indices.every((value, index) => value === index) ? indices.reverse() : indices;
}

function renderOrdering(body, question, outcome) {
  const source = catalog[question.code];
  const reference = question.image
    ? evidence(`assets/collection/${question.image}`, `${source.label}局部`, source)
    : sourceLink(source);
  if (outcome) {
    body.append(resultPanel("原卷次序", question.explanation, question.phrases.join("　")));
    body.append(reference);
    appendNext(body);
    return;
  }

  const selected = [];
  const shuffled = shuffledPhrases(question.phrases.length, cursor);
  const tray = element("div", "tiles tile-target");
  tray.setAttribute("aria-label", "已选出的顺序");
  const pool = element("div", "tiles");
  pool.setAttribute("aria-label", "可选纸签");
  const feedback = element("p", "feedback", "依次接好全部纸签后校对。");
  feedback.setAttribute("role", "status");
  const actions = element("div", "actions");
  const check = button("校对顺序", () => {
    const correct = selected.every((value, index) => value === index);
    if (correct) {
      record({ correct: true });
      return;
    }
    feedback.textContent = "顺序还有出入。点一下上方纸签取回，再调整。";
    reveal.hidden = false;
  }, "primary");
  const reveal = button("看原卷顺序", () => record({ correct: false }));
  reveal.hidden = true;
  const reset = button("重新排", () => {
    selected.length = 0;
    feedback.textContent = "已清空，可以重新点选纸签。";
    redraw();
  });

  function redraw() {
    tray.replaceChildren();
    pool.replaceChildren();
    selected.forEach((index) => {
      tray.append(button(question.phrases[index], () => {
        selected.splice(selected.indexOf(index), 1);
        redraw();
      }));
    });
    shuffled.filter((index) => !selected.includes(index)).forEach((index) => {
      pool.append(button(question.phrases[index], () => {
        selected.push(index);
        redraw();
      }));
    });
    check.disabled = selected.length !== shuffled.length;
    reset.disabled = selected.length === 0;
  }

  actions.append(button("提示", () => {
    feedback.textContent = `开头是「${question.phrases[0]}」。`;
  }), reset, check, reveal);
  body.append(tray, pool, actions, feedback);
  body.append(reference);
  redraw();
}

function proofText(question, applied) {
  return question.tokens.map((token, index) => {
    if (!token.action) return token.text;
    const action = applied[index];
    const separator = token.breakBefore && action !== "join" ? "／" : "";
    if (action === "remove") return "";
    if (action === "repeat") return separator + (token.repeatText || token.text + token.text);
    if (!action) return `${separator}〔${token.text}〕`;
    return separator + token.text;
  }).join("");
}

function renderProof(body, question, outcome) {
  const source = catalog.hanshi;
  const art = evidence(`assets/${question.image}`, "寒食帖墨迹局部", source);
  if (outcome) {
    const applied = Object.fromEntries(question.tokens.map((token, index) => [index, token.action]));
    const changes = question.tokens.filter((token) => token.action).map((token) => `${proofActions[token.action]}「${token.text}」`);
    body.append(resultPanel("校对后的读法", question.explanation, changes.join("、")));
    body.append(element("p", "preview-reading", proofText(question, applied)));
    art.open = true;
    body.append(art);
    appendNext(body);
    return;
  }

  const applied = {};
  let tool = "";
  const palette = element("div", "actions apply-tools");
  palette.setAttribute("aria-label", "选择读法");
  const tokens = element("div", "tiles proof-tokens");
  const preview = element("p", "preview-reading");
  const feedback = element("p", "feedback", "先选一种读法，再点原文中待校对的字。");
  feedback.setAttribute("role", "status");
  const actions = element("div", "actions");
  const check = button("提交校对", () => {
    const pending = question.tokens.filter((token, index) => token.action && applied[index] !== token.action);
    if (pending.length === 0) record({ correct: true });
    else {
      feedback.textContent = `还有 ${pending.length} 处读法可以调整。`;
      reveal.hidden = false;
    }
  }, "primary");
  const reveal = button("看原帖读法", () => record({ correct: false }));
  reveal.hidden = true;

  function redraw() {
    palette.replaceChildren();
    tokens.replaceChildren();
    for (const [id, label] of Object.entries(proofActions)) {
      const item = button(label, () => {
        tool = id;
        feedback.textContent = `已选「${label}」，现在点一个待校对的字。`;
        redraw();
      });
      item.setAttribute("aria-pressed", String(tool === id));
      palette.append(item);
    }
    question.tokens.forEach((token, index) => {
      if (!token.action) {
        tokens.append(element("span", "plain-token", token.text));
        return;
      }
      const item = button(token.text, () => {
        if (!tool) {
          feedback.textContent = "先选一种读法，再点这个字。";
          return;
        }
        applied[index] = tool;
        feedback.textContent = `已将「${token.text}」设为「${proofActions[tool]}」。`;
        redraw();
      });
      item.append(element("small", "", proofActions[applied[index]] || "待校对"));
      tokens.append(item);
    });
    preview.textContent = proofText(question, applied);
    check.disabled = question.tokens.some((token, index) => token.action && !applied[index]);
  }

  actions.append(button("还原", () => {
    for (const key of Object.keys(applied)) delete applied[key];
    tool = "";
    feedback.textContent = "恢复到待校对状态。";
    redraw();
  }), check, reveal);
  art.open = true;
  body.append(art, palette, tokens, preview, actions, feedback);
  redraw();
}

function renderQuestion() {
  const question = mode.questions[cursor];
  const outcome = results[cursor];
  const body = element("article");
  const count = Object.keys(results).length;
  const title = element("h2", "activity-title", question.question || question.title);
  body.append(
    element("p", "item-counter", `第 ${cursor + 1} / ${mode.questions.length} 题 · 已完成 ${count}`),
    title,
    element("p", "clue", question.clue),
  );
  if (mode.type === "reading") renderReading(body, question, outcome);
  if (mode.type === "ordering") renderOrdering(body, question, outcome);
  if (mode.type === "proof") renderProof(body, question, outcome);
  studio.replaceChildren(questionMenu(), body);
  if (outcome) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}

function renderCompletion() {
  const correct = Object.values(results).filter((result) => result.correct).length;
  const total = mode.questions.length;
  const actions = element("div", "actions");
  actions.append(
    link("回书房 · 换一种玩法", "index.html#choose", "button"),
    button("回看题目", renderQuestion),
    button("从头练习", () => {
      results = {};
      chooseItem(0);
    }, "primary"),
  );
  studio.replaceChildren(resultPanel("这一章已完成", `完成 ${total} 题，有 ${correct} 题自行答对。`), actions);
  window.scrollTo(0, 0);
}

function renderGallery() {
  modeTitle.textContent = "馆藏原图";
  description.textContent = "点馆藏名称可以回到原件页。这里展示开放影像裁切片段。";
  const list = element("div", "gallery-list");
  for (const [code, name, file] of gallery) {
    const item = element("article", "gallery-item panel");
    item.append(element("h2", "", name), figure(`assets/collection/${file}`, name, catalog[code]));
    item.append(element("p", "clue-label", "国立故宫博物院，台北 · CC BY 4.0 · 图像经裁切"));
    list.append(item);
  }
  const met = { label: "大都会艺术博物馆《十七帖》之成都帖", url: "https://www.metmuseum.org/art/collection/search/39899" };
  const cover = element("article", "gallery-item panel");
  cover.append(element("h2", "", "另一个藏本 · 大都会拓本册面"), figure("assets/collection/met-shiqi-cover.webp", "十三世纪拓本的册面", met));
  cover.append(element("p", "clue-label", "大都会艺术博物馆 · 公有领域"));
  list.append(cover);
  const credit = sourceLink({ label: "国立故宫影像许可 CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/deed.zh-hans" });
  studio.replaceChildren(list, credit);
}

function openMode() {
  const requested = window.location.hash.slice(1);
  if (requested === "gallery") {
    renderGallery();
    window.scrollTo(0, 0);
    return;
  }
  mode = modes.get(requested) || reading[0];
  modeTitle.textContent = mode.title;
  description.textContent = mode.intro;
  const saved = window.archiveProgress.get(mode.id);
  results = saved.results || {};
  cursor = Number.isInteger(saved.cursor) && saved.cursor >= 0 && saved.cursor < mode.questions.length ? saved.cursor : 0;
  renderQuestion();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", openMode);
openMode();
