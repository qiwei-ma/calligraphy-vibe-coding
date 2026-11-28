"use strict";

(() => {
  const challenges = [
    { id: "height", title: "两笔高低", glyph: "nian", instruction: "在画板上方和下方各写一笔。听同一块纸面怎样发出高音和低音。" },
    { id: "tempo", title: "快慢两拍", glyph: "qi", instruction: "写两笔差不多长的线。第一笔慢慢走，第二笔至少快一半。" },
    { id: "pause", title: "提笔留白", glyph: "bing", instruction: "写完第一笔抬起手指，默数一拍，再写第二笔。两笔之间留出至少 0.65 秒。" },
    { id: "turn", title: "笔锋回折", glyph: "qi-seven", instruction: "不提笔，先向一侧划，再折回另一侧。两段都写长一点，回放听转折。" },
    { id: "echo", title: "三声回环", glyph: "shi", instruction: "用三笔做一次高、低、高。第三笔回到和第一笔差不多的高度。" },
    { id: "compare", title: "两遍同字", glyph: "zhi", instruction: "任选一个例字写一遍，点「留作第一遍」。同一个字用不同速度再写一次。" },
  ];
  const glyphs = [
    ["bing", "病"], ["yu", "雨"], ["zi", "子"], ["nian", "年"], ["qi", "起"],
    ["zhi", "之"], ["shi", "十"], ["qi-seven", "七"],
  ];
  const characters = new Map(glyphs);
  const byId = (id) => document.getElementById(id);
  const board = byId("sound-board");
  const brush = board.getContext("2d");
  const stage = byId("sound-stage");
  const feedback = byId("sound-feedback");
  const playbackStatus = byId("sound-playback-status");
  const chooseGlyph = byId("sound-glyph");
  const guide = byId("sound-guide-image");
  const reference = byId("sound-reference");
  const guideButton = byId("sound-guide");
  const undoButton = byId("sound-undo");
  const clearButton = byId("sound-clear");
  const playButton = byId("sound-play");
  const checkButton = byId("sound-check");
  const bestButton = byId("sound-best");
  const firstButton = byId("sound-first");
  const resetFirst = byId("sound-reset-first");
  const progress = window.archiveProgress;
  const size = board.width;
  const initial = progress.get("sound");
  let activeIndex = Math.max(0, challenges.findIndex((item) => item.id === initial.activeId));
  let completed = completionSet(initial);
  let record = readRecord(initial, challenges[activeIndex]);
  let best = initial.best?.[challenges[activeIndex].id];
  let stroke = null;
  let lastRelease = null;
  let playback = null;
  let audio = null;

  function completionSet(saved) {
    const known = Array.isArray(saved.completedIds) ? saved.completedIds : [];
    return new Set(challenges.filter((item) => known.includes(item.id)).map((item) => item.id));
  }

  function readRecord(saved, challenge) {
    const prior = saved.records?.[challenge.id] || {};
    return {
      guideId: characters.has(prior.guideId) ? prior.guideId : challenge.glyph,
      guideOn: prior.guideOn === true,
      drawing: Array.isArray(prior.drawing) ? prior.drawing : [],
      first: prior.first,
    };
  }

  if (!brush) {
    stage.hidden = false;
    feedback.textContent = "当前浏览器无法打开手写画板。";
    return;
  }

  function persist() {
    const saved = progress.get("sound");
    const id = challenges[activeIndex].id;
    for (const previous of completionSet(saved)) completed.add(previous);
    const bestEntries = { ...saved.best };
    if (best && best.score >= (bestEntries[id]?.score ?? 0)) bestEntries[id] = best;
    else best = bestEntries[id];
    progress.set("sound", {
      activeId: id,
      completed: completed.size,
      completedIds: [...completed],
      records: { ...saved.records, [id]: record },
      best: bestEntries,
    });
  }

  const challengeButtons = challenges.map((challenge, index) => {
    const button = document.createElement("button");
    button.className = "button";
    button.type = "button";
    button.textContent = challenge.title;
    button.addEventListener("click", () => selectChallenge(index));
    byId("sound-challenges").append(button);
    return button;
  });

  for (const [id, glyph] of glyphs) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = glyph;
    chooseGlyph.append(option);
  }

  function draw(point, previous) {
    if (!previous) {
      brush.fillStyle = "#30251a";
      brush.beginPath();
      brush.arc(point[0], point[1], 7.5, 0, Math.PI * 2);
      brush.fill();
      return;
    }
    const localSpeed = Math.hypot(point[0] - previous[0], point[1] - previous[1]) / Math.max(4, point[2] - previous[2]);
    brush.strokeStyle = "#30251a";
    brush.lineWidth = Math.max(7, 17 - localSpeed * 2);
    brush.lineCap = "round";
    brush.beginPath();
    brush.moveTo(previous[0], previous[1]);
    brush.lineTo(point[0], point[1]);
    brush.stroke();
  }

  function renderDrawing() {
    brush.clearRect(0, 0, size, size);
    for (const { points } of record.drawing) {
      points.forEach((point, index) => draw(point, points[index - 1]));
    }
  }

  function renderGuide() {
    const src = "assets/trace/" + record.guideId + ".webp";
    if (reference.getAttribute("src") !== src) {
      reference.src = src;
      reference.alt = "例字「" + characters.get(record.guideId) + "」";
      guide.src = src;
    }
    chooseGlyph.value = record.guideId;
    guide.classList.toggle("is-rubbing", record.guideId === "shi" || record.guideId === "qi-seven");
    guide.hidden = !record.guideOn || Boolean(playback && playback.kind !== "current");
    guideButton.setAttribute("aria-pressed", String(record.guideOn));
    guideButton.textContent = record.guideOn ? "隐藏底稿" : "显示底稿";
  }

  function renderControls() {
    const hasInk = record.drawing.length > 0;
    const drawing = stroke !== null;
    const comparison = challenges[activeIndex].id === "compare";
    byId("sound-compare").hidden = !comparison;
    checkButton.disabled = drawing || !hasInk;
    undoButton.disabled = drawing || !hasInk;
    clearButton.disabled = drawing || !hasInk;
    playButton.disabled = drawing || !hasInk;
    playButton.textContent = playback?.kind === "current" ? "停止回放" : "播放这遍";
    firstButton.disabled = drawing || (!record.first && !hasInk);
    firstButton.textContent = playback?.kind === "first" ? "停止第一遍" : record.first ? "播放第一遍" : "留作第一遍";
    resetFirst.hidden = !record.first;
    bestButton.hidden = !best;
    bestButton.disabled = drawing;
    bestButton.textContent = playback?.kind === "best" ? "停止回放" : "播放最佳";
    byId("sound-best-label").textContent = best ? "本关最佳 " + best.score + " · " + characters.get(best.guideId) : "";
  }

  function renderProgress() {
    byId("sound-progress").textContent = "完成 " + completed.size + " / " + challenges.length + " 关";
    challengeButtons.forEach((button, index) => {
      const item = challenges[index];
      const done = completed.has(item.id);
      button.setAttribute("aria-pressed", String(index === activeIndex));
      button.textContent = item.title + (done ? " ✓" : "");
      button.classList.toggle("is-done", done);
    });
  }

  function selectChallenge(index) {
    const item = challenges[index];
    stopPlayback();
    if (stroke) finishStroke(stroke.pointerId, stroke.start);
    const saved = progress.get("sound");
    activeIndex = index;
    completed = completionSet(saved);
    record = readRecord(saved, item);
    best = saved.best?.[item.id];
    lastRelease = null;
    byId("sound-title").textContent = item.title;
    byId("sound-instruction").textContent = item.instruction;
    feedback.textContent = item.id === "compare" && record.first
      ? "第一遍已留下。写好第二遍再检查。" : "";
    feedback.classList.remove("is-pass");
    playbackStatus.textContent = "";
    persist();
    renderDrawing();
    renderGuide();
    renderControls();
    renderProgress();
  }

  function addPoint(event) {
    const rect = board.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * size);
    const y = Math.round(Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * size);
    const previous = stroke.points.at(-1);
    if (previous && Math.hypot(x - previous[0], y - previous[1]) < 2) return;
    const point = [x, y, Math.round(Math.max(previous?.[2] ?? 0, event.timeStamp - stroke.start))];
    stroke.points.push(point);
    draw(point, previous);
  }

  function finishStroke(pointerId, time) {
    if (pointerId !== stroke?.pointerId) return;
    record.drawing.push({ points: stroke.points, gap: stroke.gap });
    stroke = null;
    lastRelease = time;
    persist();
    renderControls();
  }

  board.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || stroke) return;
    event.preventDefault();
    stopPlayback();
    board.setPointerCapture(event.pointerId);
    stroke = {
      pointerId: event.pointerId,
      start: event.timeStamp,
      gap: lastRelease === null ? 0 : Math.round(Math.max(0, event.timeStamp - lastRelease)),
      points: [],
    };
    feedback.textContent = "";
    feedback.classList.remove("is-pass");
    playbackStatus.textContent = "";
    renderControls();
    addPoint(event);
  });

  board.addEventListener("pointermove", (event) => {
    if (event.pointerId !== stroke?.pointerId) return;
    const samples = event.getCoalescedEvents?.();
    if (samples?.length) samples.forEach(addPoint);
    else addPoint(event);
  });

  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    board.addEventListener(eventName, (event) => {
      if (event.pointerId !== stroke?.pointerId) return;
      if (eventName === "pointerup") addPoint(event);
      finishStroke(event.pointerId, event.timeStamp);
    });
  }

  chooseGlyph.addEventListener("change", () => {
    record.guideId = chooseGlyph.value;
    persist();
    renderGuide();
  });

  guideButton.addEventListener("click", () => {
    record.guideOn = !record.guideOn;
    persist();
    renderGuide();
  });

  function changeDrawing(replacement) {
    stopPlayback();
    record.drawing = replacement;
    lastRelease = null;
    feedback.textContent = "";
    feedback.classList.remove("is-pass");
    playbackStatus.textContent = "";
    persist();
    renderDrawing();
    renderControls();
  }

  undoButton.addEventListener("click", () => changeDrawing(record.drawing.slice(0, -1)));
  clearButton.addEventListener("click", () => changeDrawing([]));

  function describe(drawing) {
    return drawing.map(({ points, gap }) => {
      let distance = 0;
      let weightedY = 0;
      points.slice(1).forEach((point, index) => {
        const previous = points[index];
        const length = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        distance += length;
        weightedY += length * (point[1] + previous[1]) / 2;
      });
      const duration = Math.max(45, points.at(-1)?.[2] || 0);
      return { points, distance: distance / size, speed: distance / duration, duration, gap, y: distance ? weightedY / distance / size : 0 };
    }).filter(({ distance }) => distance >= .07);
  }

  function compareSpeed(rows) {
    const totals = rows.reduce((data, row) => ({ length: data.length + row.distance, duration: data.duration + row.duration }), { length: 0, duration: 0 });
    return totals.length / totals.duration;
  }

  function strongestTurn(points) {
    const start = points[0][0];
    let left = start;
    let right = start;
    let turn = 0;
    for (const [x] of points) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      const backFromLeft = Math.min(start - left, x - left);
      const backFromRight = Math.min(right - start, right - x);
      turn = Math.max(turn, backFromLeft, backFromRight);
    }
    return turn / size;
  }

  function evaluate(id) {
    const rows = describe(record.drawing);
    const [first, second, third] = rows;
    const required = id === "turn" ? 1 : id === "echo" ? 3 : 2;
    if (rows.length !== required && id !== "compare") {
      return { message: "这一关需要 " + required + " 笔。现在录到 " + rows.length + " 笔明显的线条。" };
    }
    switch (id) {
      case "height": {
        const gap = Math.abs(first.y - second.y);
        return { ratio: gap / .20, message: gap >= .20 ? "上下两笔拉开了音高，点回放听一下。" : "两笔的位置太接近。试试把其中一笔移到更高或更低的地方。" };
      }
      case "tempo": {
        const difference = second.speed / first.speed;
        return { ratio: difference / 1.5, message: "第二笔平均速度是第一笔的 " + difference.toFixed(1) + " 倍。" + (difference >= 1.5 ? " 听听两笔的节奏差。" : " 让第二笔更快一些。") };
      }
      case "pause":
        return { ratio: second.gap / 650, message: "提笔后停了 " + (second.gap / 1000).toFixed(2) + " 秒。" + (second.gap >= 650 ? " 回放时会听到这段留白。" : " 再多留一点空。") };
      case "turn": {
        const span = strongestTurn(first.points);
        return { ratio: span / .13, message: span >= .13 ? "同一笔里录到了向前和折返。" : "折回的两段都再拉长一点。让笔尖往左再往右，或先往右再往左。" };
      }
      case "echo": {
        const separation = Math.min(second.y - first.y, second.y - third.y);
        const difference = Math.abs(first.y - third.y);
        const ratio = Math.min(separation / .18, .17 / Math.max(.04, difference));
        return { ratio, message: ratio >= 1 ? "录到了高、低、高。首尾两笔回到了相近的高度。" : "中间一笔再放低，首尾两笔尽量回到同一高度。" };
      }
      default: {
        if (!record.first) return { message: "先留存第一遍，再检查两遍之间的节奏差。" };
        if (record.first.guideId !== record.guideId) return { message: "第一遍选的是「" + characters.get(record.first.guideId) + "」。切回同一个例字再检查。" };
        if (rows.length < 2) return { message: "第二遍至少写两笔明显的线条。" };
        const rate = compareSpeed(rows) / compareSpeed(describe(record.first.drawing));
        const difference = Math.max(rate, 1 / rate);
        return { ratio: difference / 1.35, message: "两遍中较快的一遍是较慢一遍的 " + difference.toFixed(2) + " 倍。" + (difference >= 1.35 ? " 分别回放，听同一个字的两个版本。" : " 试试明显加快或放慢第二遍。") };
      }
    }
  }

  checkButton.addEventListener("click", () => {
    const id = challenges[activeIndex].id;
    const outcome = evaluate(id);
    const passed = outcome.ratio >= 1;
    if (passed) {
      completed.add(id);
      const score = Math.min(100, Math.round(73 + (outcome.ratio - 1) * 25));
      if (!best || score > best.score) best = { score, drawing: record.drawing.slice(), guideId: record.guideId };
      persist();
      renderProgress();
      renderControls();
    }
    feedback.textContent = (passed ? "已过关。 " : "") + outcome.message;
    feedback.classList.toggle("is-pass", passed);
  });

  firstButton.addEventListener("click", () => {
    if (record.first) {
      play("first", record.first.drawing);
      return;
    }
    if (describe(record.drawing).length < 2) {
      feedback.textContent = "第一遍至少写两笔明显的线条。";
      return;
    }
    record.first = { drawing: record.drawing.slice(), guideId: record.guideId };
    changeDrawing([]);
    feedback.textContent = "第一遍已留下。用不同速度写第二遍。";
  });

  resetFirst.addEventListener("click", () => {
    record.first = undefined;
    changeDrawing([]);
    feedback.textContent = "可以重录第一遍。";
  });

  const scale = [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76];

  function playbackTimeline(drawing) {
    const marks = [];
    const tones = [];
    let cursor = 0;
    for (const [index, { points, gap }] of drawing.entries()) {
      if (!points.length) continue;
      if (index) cursor += Math.min(1500, gap);
      const strokeTime = points.at(-1)[2];
      const speedFactor = strokeTime > 2600 ? 2600 / strokeTime : 1;
      let lastNote = -Infinity;
      points.forEach((point, pointIndex) => {
        const previous = points[pointIndex - 1];
        const time = cursor + point[2] * speedFactor;
        marks.push({ time, point, previous });
        const before = points[pointIndex - 2];
        const turn = before
          && (previous[0] - before[0]) * (point[0] - previous[0])
             + (previous[1] - before[1]) * (point[1] - previous[1]) < 0;
        if (time - lastNote < (turn ? 65 : 115)) return;
        const pitch = scale[Math.round((1 - point[1] / size) * (scale.length - 1))];
        const speed = previous ? Math.hypot(point[0] - previous[0], point[1] - previous[1]) / Math.max(5, point[2] - previous[2]) : 1;
        tones.push({ time, pitch, gain: Math.min(.18, .085 + speed * .023 + (turn ? .03 : 0)), sustain: 150 - Math.min(75, speed * 13) });
        lastNote = time;
      });
      cursor += Math.max(100, strokeTime * speedFactor);
    }
    return { marks, tones, pace: Math.max(1, cursor / 12500) };
  }

  function stopPlayback() {
    if (!playback) return;
    const prior = playback;
    playback = null;
    cancelAnimationFrame(prior.frame);
    prior.nodes.forEach((oscillator) => {
      try { oscillator.stop(); } catch {}
    });
    renderDrawing();
    renderGuide();
    renderControls();
  }

  async function openAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    try {
      audio ||= new Audio();
      if (audio.state !== "running") await audio.resume();
      return audio.state === "running" ? audio : null;
    } catch {
      return null;
    }
  }

  function scheduleTone(context, tone, start, pace) {
    const time = start + tone.time / pace / 1000;
    const duration = Math.max(.045, tone.sustain / pace / 1000);
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = 440 * 2 ** ((tone.pitch - 69) / 12);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(tone.gain, time + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      envelope.disconnect();
    }, { once: true });
    oscillator.start(time);
    oscillator.stop(time + duration + .02);
    return oscillator;
  }

  async function play(kind, drawing) {
    if (!drawing?.length) return;
    const toggle = playback?.kind === kind;
    stopPlayback();
    if (toggle) {
      playbackStatus.textContent = "已停止回放。";
      return;
    }
    const current = { kind, frame: 0, nodes: [] };
    playback = current;
    renderControls();
    renderGuide();
    const context = await openAudio();
    if (playback !== current) return;
    const { marks, tones, pace } = playbackTimeline(drawing);
    const start = performance.now() + 55;
    if (context) {
      const soundStart = context.currentTime + .055;
      current.nodes = tones.map((tone) => scheduleTone(context, tone, soundStart, pace));
    }
    playbackStatus.textContent = context ? "正在回放笔迹和声音。" : "当前浏览器未开启声音，仍可回看笔迹。";
    brush.clearRect(0, 0, size, size);
    let next = 0;
    function animate(now) {
      const elapsed = (now - start) * pace;
      while (next < marks.length && marks[next].time <= elapsed) {
        draw(marks[next].point, marks[next].previous);
        next += 1;
      }
      if (next < marks.length || elapsed < (marks.at(-1)?.time ?? 0) + 170) {
        current.frame = requestAnimationFrame(animate);
      } else {
        playback = null;
        renderDrawing();
        renderGuide();
        renderControls();
        if (context) playbackStatus.textContent = "回放结束。";
      }
    }
    current.frame = requestAnimationFrame(animate);
  }

  playButton.addEventListener("click", () => play("current", record.drawing));
  bestButton.addEventListener("click", () => play("best", best?.drawing));

  selectChallenge(activeIndex);
  stage.hidden = false;
})();
