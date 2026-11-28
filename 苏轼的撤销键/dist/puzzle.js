"use strict";

(() => {
  const key = "puzzle";
  const openLicense = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/deed.zh-hans" };
  const museum = "国立故宫博物院，台北";
  const hanshi = {
    title: "北宋苏东坡书黄州寒食诗",
    url: "https://digitalarchive.npm.gov.tw/Collection/Detail/14714?dep=P",
    museum,
    license: openLicense,
  };
  const lanting = {
    title: "明文徵明书兰亭叙",
    url: "https://digitalarchive.npm.gov.tw/Collection/Detail/2521?dep=P",
    museum,
    license: openLicense,
  };
  const shiqi = {
    title: "晋王羲之十七帖",
    url: "https://digitalarchive.npm.gov.tw/Collection/Detail/27674?dep=P",
    museum,
    license: openLicense,
  };
  const shupu = {
    title: "唐孙过庭书谱",
    url: "https://digitalarchive.npm.gov.tw/opendata/Pub/Detail?id=14900&dep=P&mode=full",
    museum,
    license: openLicense,
  };
  const met = {
    title: "十七帖 · 十三世纪拓本",
    url: "https://www.metmuseum.org/art/collection/search/39899",
    museum: "大都会艺术博物馆",
    license: { name: "公有领域", url: "https://www.metmuseum.org/policies/image-resources" },
  };
  const levels = [
    { id: "hanshi-opening", name: "寒食帖 · 卷首", cols: 3, rows: 3, w: 1500, h: 1185, source: hanshi },
    { id: "hanshi-middle", name: "寒食帖 · 删补所在的中段", cols: 3, rows: 3, w: 1390, h: 1565, source: hanshi },
    { id: "hanshi-ending", name: "寒食帖 · 卷末", cols: 3, rows: 4, w: 1350, h: 1522, source: hanshi },
    { id: "huang-postscript", name: "黄庭坚跋 · 开篇", cols: 4, rows: 3, w: 1450, h: 1370, source: hanshi },
    { id: "hanshi-huang-end", name: "黄庭坚跋 · 后半", cols: 4, rows: 3, w: 1390, h: 1470, source: hanshi },
    { id: "lanting", name: "文徵明兰亭叙 · 卷首", cols: 3, rows: 4, w: 1410, h: 1507, source: lanting },
    { id: "shiqi", name: "十七帖 · 首札", cols: 3, rows: 4, w: 1150, h: 1809, source: shiqi },
    { id: "shiqi-spread", name: "十七帖 · 双开", cols: 4, rows: 3, w: 1430, h: 1317, source: shiqi },
    { id: "met-shiqi-cover", name: "十七帖 · 大都会藏本册面", cols: 3, rows: 4, w: 750, h: 1258, source: met },
    { id: "shupu", name: "孙过庭书谱 · 题首", cols: 4, rows: 4, w: 1340, h: 1527, source: shupu },
  ];
  const elements = Object.fromEntries(
    ["level", "tally", "hint", "reset", "reference", "reference-image", "reference-source", "meta", "title",
      "moves", "status", "board", "result", "result-copy", "credit", "source", "license", "next"]
      .map((name) => [name, document.getElementById(`puzzle-${name}`)])
  );

  function positionMatches(pieces) {
    return pieces.every((piece, index) => piece === index);
  }

  function shuffledPieces(count, previous = []) {
    const pieces = Array.from({ length: count }, (_, index) => index);
    for (let index = count - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [pieces[index], pieces[swap]] = [pieces[swap], pieces[index]];
    }
    if (pieces.filter((piece, index) => piece !== index).length < 4 ||
        pieces.every((piece, index) => piece === previous[index])) {
      const offset = previous[0] === 1 ? 2 : 1;
      return pieces.map((_, index) => (index + offset) % count);
    }
    return pieces;
  }

  function validRun(level, candidate) {
    if (!candidate || !Array.isArray(candidate.pieces)) return false;
    const count = level.cols * level.rows;
    return candidate.pieces.length === count && new Set(candidate.pieces).size === count &&
      candidate.pieces.every((piece) => Number.isInteger(piece) && piece >= 0 && piece < count) &&
      Number.isSafeInteger(candidate.moves) && candidate.moves >= 0;
  }

  const saved = window.archiveProgress.get(key);
  const runs = {};
  const completed = new Set();
  for (const level of levels) {
    const prior = saved.runs?.[level.id];
    if (validRun(level, prior)) runs[level.id] = { pieces: Array.from(prior.pieces), moves: prior.moves };
    if ((Array.isArray(saved.completedIds) && saved.completedIds.includes(level.id)) ||
        (runs[level.id] && positionMatches(runs[level.id].pieces))) {
      completed.add(level.id);
    }
  }
  let active = levels.find((level) => level.id === saved.active) || levels[0];
  let run;
  let selected = null;
  let tileButtons = [];

  function save() {
    window.archiveProgress.set(key, {
      active: active.id,
      completed: completed.size,
      completedIds: Array.from(completed),
      runs,
    });
  }

  function referenceVisible(show) {
    elements.reference.hidden = !show;
    elements.hint.setAttribute("aria-expanded", String(show));
    elements.hint.textContent = show ? "收起原图" : "看原图";
  }

  function imagePath(level) {
    return `assets/collection/${level.id}.webp`;
  }

  function updateLevelNames() {
    for (const option of elements.level.options) {
      const level = levels.find((item) => item.id === option.value);
      option.textContent = `${completed.has(level.id) ? "✓ " : ""}${level.name} · ${level.cols}×${level.rows}`;
    }
    elements.tally.textContent = `已拼合 ${completed.size} / ${levels.length} 幅`;
  }

  function updateBoard(message) {
    const solved = positionMatches(run.pieces);
    elements.board.classList.toggle("is-solved", solved);
    elements.result.hidden = !solved;
    elements.moves.textContent = `${run.moves} 次交换`;
    elements.status.textContent = message;

    tileButtons.forEach((tile, index) => {
      const piece = run.pieces[index];
      tile.dataset.piece = String(piece);
      const x = (piece % active.cols) / (active.cols - 1) * 100;
      const y = Math.floor(piece / active.cols) / (active.rows - 1) * 100;
      tile.style.backgroundPosition = `${x}% ${y}%`;
      tile.setAttribute("aria-pressed", String(selected === index));
      tile.disabled = solved;
    });

    if (solved) {
      const { source } = active;
      elements["result-copy"].textContent = `${run.moves} 次交换后，${active.name}已复原。`;
      elements.credit.textContent = `${source.title} · ${source.museum}${source === met ? "" : " · 馆藏影像局部"}`;
      elements.source.href = source.url;
      elements.license.textContent = source.license.name;
      elements.license.href = source.license.url;
      elements.next.hidden = completed.size === levels.length;
    }
  }

  function selectTile(index) {
    if (positionMatches(run.pieces)) return;
    if (selected === index) {
      selected = null;
      updateBoard("已取消选择。");
      return;
    }
    if (selected === null) {
      selected = index;
      updateBoard("已选中一块，再点一块交换。");
      return;
    }
    [run.pieces[selected], run.pieces[index]] = [run.pieces[index], run.pieces[selected]];
    run.moves += 1;
    selected = null;
    const solved = positionMatches(run.pieces);
    if (solved) {
      completed.add(active.id);
      updateLevelNames();
    }
    save();
    updateBoard(solved ? "拼合完成。" : "已交换，可以继续拼合。");
    if (solved) elements.source.focus({ preventScroll: true });
  }

  function drawLevel() {
    const { cols, rows, w, h } = active;
    const board = elements.board;
    board.style.setProperty("--columns", cols);
    board.style.setProperty("--rows", rows);
    board.style.setProperty("--ratio", `${w} / ${h}`);
    board.style.setProperty("--board-max", `${Math.min(575, Math.round(690 * w / h))}px`);
    elements.title.textContent = active.name;
    elements.meta.textContent = `${cols} 列 · ${rows} 行`;
    elements.level.value = active.id;
    elements["reference-image"].src = imagePath(active);
    elements["reference-image"].alt = active.name;
    elements["reference-source"].href = active.source.url;
    referenceVisible(false);
    selected = null;
    tileButtons = run.pieces.map((_, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "puzzle-tile";
      tile.dataset.slot = String(index);
      tile.style.backgroundImage = `url("${imagePath(active)}")`;
      tile.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
      tile.setAttribute("aria-label", `第 ${Math.floor(index / cols) + 1} 行，第 ${(index % cols) + 1} 列`);
      tile.addEventListener("click", () => selectTile(index));
      return tile;
    });
    board.replaceChildren(...tileButtons);
    updateLevelNames();
    updateBoard(positionMatches(run.pieces) ? "这幅图已拼合。" : "先点两块，试着对齐一处笔画。");
  }

  function openLevel(level) {
    active = level;
    run = runs[level.id] ||= { pieces: shuffledPieces(level.cols * level.rows), moves: 0 };
    drawLevel();
    save();
  }

  for (const level of levels) {
    const option = document.createElement("option");
    option.value = level.id;
    elements.level.append(option);
  }
  elements.level.addEventListener("change", () => {
    const level = levels.find((item) => item.id === elements.level.value);
    if (level) openLevel(level);
  });
  elements.hint.addEventListener("click", () => referenceVisible(elements.reference.hidden));
  elements.reset.addEventListener("click", () => {
    run = runs[active.id] = { pieces: shuffledPieces(active.cols * active.rows, run.pieces), moves: 0 };
    drawLevel();
    save();
    elements.status.textContent = "已经重新打乱。";
  });
  elements.next.addEventListener("click", () => {
    const start = levels.indexOf(active);
    for (let offset = 1; offset < levels.length; offset += 1) {
      const level = levels[(start + offset) % levels.length];
      if (!completed.has(level.id)) {
        openLevel(level);
        elements.level.focus({ preventScroll: true });
        break;
      }
    }
  });
  elements.board.addEventListener("keydown", (event) => {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -active.cols, ArrowDown: active.cols };
    if (!Object.hasOwn(offsets, event.key) || !event.target.matches(".puzzle-tile")) return;
    const next = Number(event.target.dataset.slot) + offsets[event.key];
    if (!tileButtons[next]) return;
    event.preventDefault();
    tileButtons[next].focus();
  });
  openLevel(active);
})();
