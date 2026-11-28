"use strict";

(() => {
  const npmCredit = "国立故宫博物院，台北 · CC BY 4.0 · 图像经裁切";
  const hanshi = { url: "https://digitalarchive.npm.gov.tw/Collection/Detail/14714?dep=P", credit: npmCredit };
  const lanting = { url: "https://digitalarchive.npm.gov.tw/Collection/Detail/2521?dep=P", credit: npmCredit };
  const shiqi = { url: "https://digitalarchive.npm.gov.tw/Collection/Detail/27663?dep=P", credit: npmCredit };
  const shupu = { url: "https://digitalarchive.npm.gov.tw/opendata/Pub/Detail?id=14900&dep=P&mode=full", credit: npmCredit };
  const met = { url: "https://www.metmuseum.org/art/collection/search/39899", credit: "大都会艺术博物馆 · 公有领域" };
  const works = [
    { id: "hanshi-opening", title: "寒食帖 · 卷首", source: hanshi, label: "苏轼从「已過三寒食」起笔，用三个寒食节数自己来到黄州的时间。" },
    { id: "hanshi-middle", title: "寒食帖 · 改写处", source: hanshi, label: "「何殊病少年」的「病」补写在字列旁。看一眼正文，再看看它留在行间的墨迹。" },
    { id: "hanshi-ending", title: "寒食帖 · 第二首诗结尾", source: hanshi, label: "卷末的「右黃州寒食二首」标记前面的正文，两首诗在这里收束。" },
    { id: "huang-postscript", title: "黄庭坚跋 · 开头", source: hanshi, label: "黄庭坚写到东坡此诗似李白，又分别说起这卷书法让他想到的几位前人。" },
    { id: "hanshi-huang-end", title: "黄庭坚跋 · 后半", source: hanshi, label: "读「試使東坡復為之，未必及此」，看看同一卷上后来者如何评价眼前的书写。" },
    { id: "lanting", title: "文徵明《兰亭叙》· 卷首", source: lanting, label: "卷首写东晋「永和九年」，这件纸本行书则是文徵明在 1558 年写成的。" },
    { id: "shiqi", title: "十七帖 · 首札", source: shiqi, label: "从首札开头的「十七日先書」找帖名，也留意拓本上浅色的字和深色的底。" },
    { id: "shiqi-spread", title: "十七帖 · 首札双开", source: shiqi, label: "把视线从一封短札拉到双开，看看信札怎样被编成一册法帖。" },
    { id: "shupu", title: "孙过庭《书谱》· 题首", source: shupu, label: "孙过庭的《书谱》著录为草书。沿字列看相邻笔画哪里相连，哪里留出空白。" },
    { id: "met-shiqi-cover", title: "十七帖 · 大都会藏拓本册面", source: met, label: "大都会所藏拓本制于 13 世纪。册面和晋代书信文字属于不同的时间。" },
  ];
  const prompts = [
    { title: "寒食帖里的改稿", hint: "选寒食帖的开头、改写处和结尾，看看修改落在哪一段。", works: ["hanshi-opening", "hanshi-middle", "hanshi-ending"] },
    { title: "卷后的第二位作者", hint: "把寒食诗结尾与黄庭坚跋前后相接，辨认苏轼写完、黄庭坚接笔的地方。", works: ["hanshi-ending", "huang-postscript", "hanshi-huang-end"] },
    { title: "几百年后的兰亭", hint: "把文徵明《兰亭叙》同孙过庭《书谱》和《十七帖》放在一起，比比用笔与承载文字的材料。", works: ["lanting", "shupu", "shiqi"] },
    { title: "晋人的信后来怎样了", hint: "从国立故宫藏《十七帖》首札读到双开，再看大都会藏本的册面。", works: ["shiqi", "shiqi-spread", "met-shiqi-cover"] },
  ];

  const maximum = 3;
  const objects = new Map(works.map((work) => [work.id, work]));
  const progress = window.archiveProgress;
  const saved = progress.get("exhibit");
  let chosen = Array.isArray(saved.chosen) ? [...new Set(saved.chosen.filter((id) => objects.has(id)))].slice(0, maximum) : [];
  let name = typeof saved.name === "string" ? saved.name.slice(0, 30) : "";
  const captions = Object.fromEntries(works.map((work) => [
    work.id, typeof saved.captions?.[work.id] === "string" ? saved.captions[work.id].slice(0, 85) : work.label,
  ]));
  let generated = Boolean(saved.completed);
  let exporting = false;
  const previewLabels = new Map();
  const byId = (id) => document.getElementById(id);
  const nameInput = byId("exhibit-name");
  const status = byId("exhibit-status");
  const download = byId("download-exhibit");
  const exportStatus = byId("download-status");

  function make(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function imageSource(id) {
    return "assets/collection/" + id + ".webp";
  }

  function persist() {
    progress.set("exhibit", { chosen, name, captions, completed: generated ? 1 : 0 });
  }

  function exhibitData() {
    return {
      name: name.trim() || "我的书法小展",
      works: chosen.map((id) => ({ ...objects.get(id), caption: captions[id].trim() || objects.get(id).label })),
    };
  }

  const cardButtons = new Map();
  for (const work of works) {
    const button = make("button", "exhibit-choice");
    button.type = "button";
    const image = make("img");
    image.src = imageSource(work.id);
    image.alt = "";
    image.loading = "lazy";
    const number = make("b");
    number.setAttribute("aria-hidden", "true");
    button.append(image, make("span", "", work.title), number);
    button.addEventListener("click", () => {
      const position = chosen.indexOf(work.id);
      if (position >= 0) {
        chosen = chosen.filter((id) => id !== work.id);
        status.textContent = "已移除" + work.title + "。";
      } else if (chosen.length < maximum) {
        chosen = [...chosen, work.id];
        status.textContent = "已加入" + work.title + "。";
      } else {
        status.textContent = "已选满三张。可以点已有勾选的图移除。";
        byId("edit-link").textContent = "已选满 3 张 · 去替换 ↓";
        return;
      }
      persist();
      render();
    });
    cardButtons.set(work.id, { button, number });
    byId("collection-list").append(button);
  }

  for (const prompt of prompts) {
    const button = make("button", "exhibit-theme");
    button.type = "button";
    button.append(make("strong", "", prompt.title), make("span", "", prompt.hint));
    button.addEventListener("click", () => {
      chosen = [...prompt.works];
      if (!name.trim() || prompts.some((preset) => preset.title === name)) name = prompt.title;
      nameInput.value = name;
      status.textContent = "已选入三张图，可以替换图片和改写展签。";
      persist();
      render();
      nameInput.focus();
    });
    byId("theme-list").append(button);
  }

  function updateNameAndCaptions() {
    const data = exhibitData();
    byId("poster-title").textContent = data.name;
    for (const work of data.works) {
      const line = previewLabels.get(work.id);
      if (line) line.textContent = work.caption;
    }
  }

  function arrangeButton(label, disabled, fn) {
    const button = make("button", "button", label);
    button.type = "button";
    button.disabled = disabled;
    button.addEventListener("click", fn);
    return button;
  }

  function renderSelected() {
    const rows = chosen.map((id, index) => {
      const work = objects.get(id);
      const row = make("li");
      const field = make("textarea");
      field.id = "caption-" + id;
      field.maxLength = 85;
      field.value = captions[id];
      field.placeholder = work.label;
      field.addEventListener("input", () => {
        captions[id] = field.value;
        persist();
        updateNameAndCaptions();
      });
      const label = make("label", "", (index + 1) + ". " + work.title);
      label.htmlFor = field.id;
      const actions = make("div", "exhibit-order");
      function move(to) {
        [chosen[index], chosen[to]] = [chosen[to], chosen[index]];
        persist();
        render();
        byId(field.id).focus();
      }
      actions.append(
        arrangeButton("向上", index === 0, () => move(index - 1)),
        arrangeButton("向下", index === chosen.length - 1, () => move(index + 1)),
        arrangeButton("移除", false, () => {
          chosen = chosen.filter((item) => item !== id);
          persist();
          render();
          const next = byId("caption-" + chosen[Math.min(index, chosen.length - 1)]);
          (next || nameInput).focus();
        }),
        arrangeButton("用参考展签", false, () => {
          captions[id] = work.label;
          field.value = work.label;
          persist();
          updateNameAndCaptions();
        }),
      );
      row.append(label, field, actions);
      return row;
    });
    byId("selected-list").replaceChildren(...rows);
    byId("edit-empty").hidden = chosen.length > 0;
  }

  function renderPreview() {
    previewLabels.clear();
    const figures = chosen.map((id, index) => {
      const work = objects.get(id);
      const figure = make("figure");
      const image = make("img");
      image.src = imageSource(id);
      image.alt = work.title;
      image.loading = "lazy";
      const figcaption = make("figcaption");
      const line = make("p");
      const source = make("a", "", work.source.credit + " ↗");
      source.href = work.source.url;
      source.target = "_blank";
      source.rel = "noopener";
      figcaption.append(make("strong", "", (index + 1) + ". " + work.title), line, source);
      figure.append(image, figcaption);
      previewLabels.set(id, line);
      return figure;
    });
    byId("poster-works").replaceChildren(...figures);
    byId("exhibit-preview").hidden = chosen.length === 0;
    updateNameAndCaptions();
  }

  function render() {
    for (const [id, { button, number }] of cardButtons) {
      const place = chosen.indexOf(id);
      button.setAttribute("aria-pressed", String(place >= 0));
      number.textContent = place >= 0 ? "已选 " + (place + 1) : "";
      number.hidden = place < 0;
    }
    byId("edit-link").textContent = "已选 " + chosen.length + " / " + maximum + " · 编辑小展 ↓";
    byId("finish-exhibit").disabled = chosen.length !== maximum;
    download.disabled = chosen.length !== maximum || exporting;
    renderSelected();
    renderPreview();
  }

  nameInput.value = name;
  nameInput.addEventListener("input", () => {
    name = nameInput.value;
    persist();
    updateNameAndCaptions();
  });

  function markGenerated() {
    generated = true;
    persist();
  }

  byId("finish-exhibit").addEventListener("click", () => {
    if (chosen.length !== maximum) return;
    markGenerated();
    status.textContent = "小展已保存，可以下载竖版图片。";
    byId("preview-title").focus();
    byId("exhibit-preview").scrollIntoView({ block: "start" });
  });

  function loadImage(id) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = imageSource(id);
    });
  }

  function wrappedLines(context, text, width) {
    const lines = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const letter of paragraph) {
        if (line && context.measureText(line + letter).width > width) {
          lines.push(line);
          line = letter;
        } else {
          line += letter;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function createPoster(data, images) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    const context = canvas.getContext("2d");
    const left = 64;
    const width = canvas.width - left * 2;
    const ink = "#262018";
    const rust = "#6f231d";
    const muted = "#62564a";
    const rule = "#d8c8b1";
    const titleFont = 'bold 59px "Songti SC", "Noto Serif SC", serif';
    const captionFont = '32px "PingFang SC", sans-serif';
    const captionSpacing = 43;
    context.font = titleFont;
    const titleLines = wrappedLines(context, data.name, width);
    const titleHeight = 102 + titleLines.length * 72;
    context.font = captionFont;
    const captions = data.works.map((work) => wrappedLines(context, work.caption.replace(/\s*\n\s*/g, " "), width));
    const sectionHeights = captions.map((lines) => 631 + captionSpacing * lines.length);
    canvas.height = titleHeight + sectionHeights.reduce((sum, next) => sum + next, 0) + 60;
    context.fillStyle = "#fffbf1";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = rust;
    context.font = titleFont;
    titleLines.forEach((line, index) => context.fillText(line, left, 105 + index * 72));

    let top = titleHeight;
    for (const [index, work] of data.works.entries()) {
      const image = images[index];
      const imageHeight = 450;
      const boxY = top + 25;
      const fit = Math.min(width / image.naturalWidth, imageHeight / image.naturalHeight);
      const imageWidth = image.naturalWidth * fit;
      const height = image.naturalHeight * fit;
      context.fillStyle = rule;
      context.fillRect(left, top, width, 2);
      context.fillStyle = "#eee2cd";
      context.fillRect(left, boxY, width, imageHeight);
      context.drawImage(image, left + (width - imageWidth) / 2, boxY + (imageHeight - height) / 2, imageWidth, height);
      context.fillStyle = rust;
      context.font = 'bold 37px "Songti SC", "Noto Serif SC", serif';
      context.fillText((index + 1) + ". " + work.title, left, top + 533);
      context.fillStyle = ink;
      context.font = captionFont;
      captions[index].forEach((line, lineIndex) => context.fillText(line, left, top + 581 + lineIndex * captionSpacing));
      const creditY = top + 583 + captions[index].length * captionSpacing;
      context.fillStyle = muted;
      context.font = '23px "PingFang SC", sans-serif';
      context.fillText(work.source.credit, left, creditY);
      context.fillText(work.source.url.replace("https://", ""), left, creditY + 27);
      top += sectionHeights[index];
    }

    if (data.works.some((work) => work.source.credit === npmCredit)) {
      context.fillText("影像授权 creativecommons.org/licenses/by/4.0", left, canvas.height - 37);
    }
    return canvas;
  }

  download.addEventListener("click", async () => {
    if (chosen.length !== maximum || exporting) return;
    const data = exhibitData();
    exporting = true;
    download.disabled = true;
    exportStatus.textContent = "正在生成图片…";
    try {
      const images = await Promise.all(data.works.map((work) => loadImage(work.id)));
      const poster = createPoster(data, images);
      const blob = await new Promise((resolve) => poster.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG conversion failed");
      const url = URL.createObjectURL(blob);
      const link = make("a");
      link.href = url;
      link.download = data.name.replace(/[\\/:*?"<>|]/g, "-") + ".png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 8000);
      markGenerated();
      exportStatus.textContent = "图片已生成。";
    } catch {
      exportStatus.textContent = "此浏览器未能保存图片，仍可使用上方的小展预览。";
    } finally {
      exporting = false;
      download.disabled = chosen.length !== maximum;
    }
  });

  render();
})();
