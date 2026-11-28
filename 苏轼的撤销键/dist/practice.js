"use strict";

(() => {
  const hanshi = {
    title: "苏轼《黄州寒食诗》",
    url: "https://digitalarchive.npm.gov.tw/Collection/Detail?dep=P&id=14714",
  };
  const lanting = {
    title: "文徵明《兰亭叙》",
    url: "https://digitalarchive.npm.gov.tw/Collection/Detail/2521?dep=P",
  };
  const shiqi = {
    title: "王羲之《十七帖》拓本",
    url: "https://digitalarchive.npm.gov.tw/Collection/Detail/27674?dep=P",
    rubbing: true,
  };
  const characters = [
    { id: "bing", glyph: "病", source: hanshi, phrase: "「何殊病少年」的补字", tip: "看上方的短点和右下收紧的弧线。" },
    { id: "yu", glyph: "雨", source: hanshi, phrase: "「雨勢來不已」后点去的字", tip: "看宽厚的上横和中央的尖角。" },
    { id: "zi", glyph: "子", source: hanshi, phrase: "「年」后点去的字", tip: "看两个较厚的笔段之间怎样转弯。" },
    { id: "nian", glyph: "年", source: hanshi, phrase: "「年年欲惜春」的第一个字", tip: "看几道横画叠在一起，长竖伸出多远。" },
    { id: "qi", glyph: "起", source: hanshi, phrase: "「死灰吹不起」的末字", tip: "看字底向右延伸的长线。" },
    { id: "zhi", glyph: "之", source: lanting, phrase: "「山陰之蘭亭」", tip: "看中间向左回折，末笔再向右铺开。" },
    { id: "shi", glyph: "十", source: shiqi, phrase: "「十七日先書」的第一个字", tip: "看两笔交叉的位置，以及竖画伸出多长。" },
    { id: "qi-seven", glyph: "七", source: shiqi, phrase: "「十七日先書」的第二个字", tip: "看横画向右挑尖，竖画从下方向右弯。" },
  ];

  const byId = (id) => document.getElementById(id);
  const board = byId("writing-board");
  const boardContext = board.getContext("2d");
  const boardSize = board.width;
  const ink = "#252016";
  const status = byId("practice-feedback");
  const guide = byId("trace-guide");
  const guideButton = byId("toggle-guide");
  const saveButton = byId("save-writing");
  const undoButton = byId("undo-stroke");
  const clearButton = byId("clear-writing");
  const previousButton = byId("previous-character");
  const nextButton = byId("next-character");
  const previewCanvases = [byId("first-preview"), byId("second-preview")];
  const replayButtons = [byId("replay-first"), byId("replay-second")];
  const progress = window.archiveProgress;

  if (!boardContext) {
    status.textContent = "当前浏览器无法打开手写画板。";
    byId("comparison").hidden = true;
    byId("writing-area").hidden = true;
    byId("practice-stage").hidden = false;
    return;
  }

  function completedIds(saved) {
    const ids = Array.isArray(saved.completedIds) ? saved.completedIds : [];
    return new Set(characters.filter((character) => ids.includes(character.id)).map((character) => character.id));
  }

  function getRecord(saved, id) {
    const stored = saved.records?.[id] || {};
    return {
      passes: Array.isArray(stored.passes) ? stored.passes.slice(0, 2) : [],
      draft: Array.isArray(stored.draft) ? stored.draft : [],
      showGuide: stored.showGuide,
    };
  }

  const initial = progress.get("practice");
  const restoredIndex = characters.findIndex((character) => character.id === initial.activeId);
  let activeIndex = Math.max(0, restoredIndex);
  let completed = completedIds(initial);
  let record = getRecord(initial, characters[activeIndex].id);
  let activeStroke = null;
  let lastStrokeTime = 0;
  let playback = null;
  let frame = 0;

  function persist() {
    const latest = progress.get("practice");
    const id = characters[activeIndex].id;
    for (const finishedId of completedIds(latest)) {
      completed.add(finishedId);
    }
    progress.set("practice", {
      activeId: id,
      completed: completed.size,
      completedIds: [...completed],
      records: { ...latest.records, [id]: record },
    });
  }

  const characterButtons = characters.map((character, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button character-button";
    button.textContent = character.glyph;
    button.addEventListener("click", () => selectCharacter(index));
    byId("characters").append(button);
    return button;
  });

  function renderProgress() {
    byId("practice-progress").textContent = "已练 " + completed.size + " / " + characters.length + " 字";
    characterButtons.forEach((button, index) => {
      const character = characters[index];
      const done = completed.has(character.id);
      button.classList.toggle("is-done", done);
      button.setAttribute("aria-pressed", String(index === activeIndex));
      button.setAttribute("aria-label", character.glyph + (done ? "，已练" : ""));
    });
  }

  function renderGuide() {
    const visible = record.showGuide ?? record.passes.length === 0;
    guide.hidden = !visible;
    guideButton.setAttribute("aria-pressed", String(visible));
    guideButton.textContent = visible ? "底稿已开" : "底稿已关";
  }

  function renderWritingControls() {
    const disabled = record.draft.length === 0 || activeStroke !== null;
    saveButton.disabled = disabled;
    undoButton.disabled = disabled;
    clearButton.disabled = disabled;
  }

  function render() {
    const character = characters[activeIndex];
    const complete = record.passes.length === 2;
    const image = "assets/trace/" + character.id + ".webp";
    const specimen = byId("specimen-image");
    specimen.alt = character.source.title + "中的「" + character.glyph + "」";
    if (specimen.getAttribute("src") !== image) {
      specimen.src = image;
      guide.src = image;
    }
    guide.classList.toggle("is-rubbing", Boolean(character.source.rubbing));
    byId("reference-title").textContent = character.source.title;
    byId("reference-phrase").textContent = character.phrase;
    byId("reference-tip").textContent = character.tip;
    byId("reference-source").href = character.source.url;
    byId("writing-area").hidden = complete;
    byId("comparison").hidden = !complete;
    byId("writing-title").textContent = record.passes.length === 0 ? "第一遍" : "第二遍";
    saveButton.textContent = record.passes.length === 0 ? "保存第一遍" : "保存并对照";
    nextButton.disabled = activeIndex === characters.length - 1;
    previousButton.disabled = activeIndex === 0;
    renderGuide();
    renderWritingControls();
    renderProgress();
    if (complete) {
      previewCanvases.forEach((canvas, index) => renderInk(canvas.getContext("2d"), record.passes[index]));
    } else {
      renderInk(boardContext, record.draft);
    }
  }

  function selectCharacter(index) {
    if (index === activeIndex || !characters[index]) return;
    stopPlayback();
    if (activeStroke) finishStroke(activeStroke.pointerId);
    const latest = progress.get("practice");
    completed = completedIds(latest);
    activeIndex = index;
    record = getRecord(latest, characters[index].id);
    lastStrokeTime = 0;
    persist();
    render();
    status.textContent = record.passes.length === 1 ? "已恢复第一遍和本字草稿。" : "";
  }

  function navigate(index) {
    selectCharacter(index);
    byId("practice-stage").scrollIntoView({ block: "nearest" });
  }

  function drawDot(context, point) {
    context.fillStyle = ink;
    context.beginPath();
    context.arc(point[0], point[1], point[3] / 2, 0, Math.PI * 2);
    context.fill();
  }

  function drawSegment(context, previous, current) {
    context.strokeStyle = ink;
    context.lineWidth = (previous[3] + current[3]) / 2;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(previous[0], previous[1]);
    context.lineTo(current[0], current[1]);
    context.stroke();
  }

  function renderInk(context, strokes) {
    context.clearRect(0, 0, boardSize, boardSize);
    for (const { points } of strokes) {
      if (points.length === 0) continue;
      drawDot(context, points[0]);
      for (let index = 1; index < points.length; index += 1) {
        drawSegment(context, points[index - 1], points[index]);
      }
    }
  }

  function coordinates(event) {
    const bounds = board.getBoundingClientRect();
    const toBoard = (distance, side) => Math.round(Math.max(0, Math.min(1, distance / side)) * boardSize);
    return [toBoard(event.clientX - bounds.left, bounds.width), toBoard(event.clientY - bounds.top, bounds.height)];
  }

  function addPoint(event) {
    const [x, y] = coordinates(event);
    const points = activeStroke.points;
    const previous = points.at(-1);
    const elapsed = Math.round(Math.max(previous?.[2] ?? 0, event.timeStamp - activeStroke.startTime));
    if (previous && Math.hypot(x - previous[0], y - previous[1]) < 2) return;
    const speed = previous ? Math.hypot(x - previous[0], y - previous[1]) / Math.max(4, elapsed - previous[2]) : 0;
    const suggested = event.pointerType === "pen" && event.pressure > 0
      ? 4 + event.pressure * 22
      : Math.max(6, 19 - speed * 2);
    const width = Math.round(previous ? previous[3] * .58 + suggested * .42 : suggested);
    const point = [x, y, elapsed, width];
    points.push(point);
    if (previous) drawSegment(boardContext, previous, point);
    else drawDot(boardContext, point);
  }

  function finishStroke(pointerId, event) {
    if (pointerId !== activeStroke?.pointerId) return;
    if (event?.type === "pointerup") addPoint(event);
    const { points, pause } = activeStroke;
    record.draft.push({ points, pause });
    activeStroke = null;
    lastStrokeTime = performance.now();
    persist();
    renderWritingControls();
  }

  board.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || activeStroke) return;
    event.preventDefault();
    activeStroke = {
      pointerId: event.pointerId,
      startTime: event.timeStamp,
      pause: lastStrokeTime ? Math.min(700, Math.round(performance.now() - lastStrokeTime)) : 240,
      points: [],
    };
    board.setPointerCapture(event.pointerId);
    status.textContent = "";
    renderWritingControls();
    addPoint(event);
  });

  board.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activeStroke?.pointerId) return;
    const samples = event.getCoalescedEvents?.();
    if (samples?.length) {
      for (const sample of samples) addPoint(sample);
    } else {
      addPoint(event);
    }
  });

  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    board.addEventListener(name, (event) => finishStroke(event.pointerId, event));
  }

  byId("enlarge-specimen").addEventListener("click", () => {
    const dialog = byId("specimen-dialog");
    const specimen = byId("specimen-image");
    const enlarged = byId("enlarged-specimen");
    enlarged.src = specimen.src;
    enlarged.alt = specimen.alt;
    dialog.showModal();
  });

  guideButton.addEventListener("click", () => {
    record.showGuide = guide.hidden;
    persist();
    renderGuide();
  });

  function replaceDraft(strokes, message) {
    record.draft = strokes;
    persist();
    renderInk(boardContext, strokes);
    renderWritingControls();
    status.textContent = message;
  }

  undoButton.addEventListener("click", () => replaceDraft(record.draft.slice(0, -1), "已撤销最后一笔。"));
  clearButton.addEventListener("click", () => replaceDraft([], "这遍已清空。"));

  saveButton.addEventListener("click", () => {
    if (!record.draft.length || activeStroke || record.passes.length >= 2) return;
    record.passes.push(record.draft);
    record.draft = [];
    record.showGuide = false;
    lastStrokeTime = 0;
    const finished = record.passes.length === 2;
    if (finished) completed.add(characters[activeIndex].id);
    persist();
    render();
    status.textContent = finished ? "两遍已保存，可以分别回放。" : "第一遍已保存。照着原帖再写一次。";
    if (finished) byId("comparison-title").focus();
  });

  function stopPlayback() {
    if (playback === null) return;
    cancelAnimationFrame(frame);
    const { index } = playback;
    playback = null;
    replayButtons[index].textContent = "回放";
    renderInk(previewCanvases[index].getContext("2d"), record.passes[index]);
  }

  function play(index) {
    const wasPlaying = playback?.index === index;
    stopPlayback();
    if (wasPlaying) return;
    const strokes = record.passes[index];
    const context = previewCanvases[index].getContext("2d");
    const timeline = [];
    let start = 0;
    for (const { points, pause } of strokes) {
      let previous = null;
      if (timeline.length > 0) start += pause;
      const duration = points.at(-1)?.[2] ?? 0;
      const strokeScale = duration > 1200 ? 1200 / duration : 1;
      for (const point of points) {
        timeline.push({ time: start + point[2] * strokeScale, previous, point });
        previous = point;
      }
      start += duration * strokeScale;
    }
    const pace = Math.max(1, start / 7000);
    const playbackStart = performance.now();
    playback = { index };
    replayButtons[index].textContent = "停止";
    context.clearRect(0, 0, boardSize, boardSize);
    let step = 0;
    function animate(now) {
      const elapsed = (now - playbackStart) * pace;
      while (step < timeline.length && timeline[step].time <= elapsed) {
        const { previous, point } = timeline[step];
        if (previous) drawSegment(context, previous, point);
        else drawDot(context, point);
        step += 1;
      }
      if (step === timeline.length) {
        replayButtons[index].textContent = "回放";
        playback = null;
      } else {
        frame = requestAnimationFrame(animate);
      }
    }
    frame = requestAnimationFrame(animate);
  }

  replayButtons.forEach((button, index) => button.addEventListener("click", () => play(index)));

  byId("redo-character").addEventListener("click", () => {
    stopPlayback();
    record = { passes: [], draft: [], showGuide: true };
    lastStrokeTime = 0;
    persist();
    render();
    status.textContent = "可以开始新的一遍。";
  });

  byId("export-writing").addEventListener("click", () => {
    stopPlayback();
    const character = characters[activeIndex];
    const output = document.createElement("canvas");
    const margin = 34;
    const top = 100;
    output.width = boardSize * 2 + margin * 3;
    output.height = boardSize + top + 80;
    const context = output.getContext("2d");
    context.fillStyle = "#f5eee0";
    context.fillRect(0, 0, output.width, output.height);
    context.fillStyle = ink;
    context.font = "bold 38px serif";
    context.fillText("临写 · " + character.glyph, margin, 65);
    previewCanvases.forEach((preview, index) => {
      const x = margin + index * (boardSize + margin);
      context.fillStyle = "#fffcf1";
      context.fillRect(x, top, boardSize, boardSize);
      context.drawImage(preview, x, top);
      context.fillStyle = ink;
      context.font = "28px sans-serif";
      context.fillText(index === 0 ? "第一遍" : "第二遍", x, top + boardSize + 45);
    });
    output.toBlob((blob) => {
      if (!blob) {
        status.textContent = "未能生成笔迹图片，可以重试。";
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "临写-" + character.glyph + ".png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 8000);
    }, "image/png");
  });

  previousButton.addEventListener("click", () => navigate(activeIndex - 1));
  nextButton.addEventListener("click", () => navigate(activeIndex + 1));
  render();
  byId("practice-stage").hidden = false;
  byId("practice-nav").hidden = false;
})();
