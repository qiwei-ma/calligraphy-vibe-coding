"use strict";

window.MuseumPassageComparison = (() => {
  // Windows in the native pixel coordinates of each stitched scan. In both,
  // the column starts with 是日也 and ends with 仰. Do not align whole rolls:
  // the Dingwu photograph continues for many metres beyond the rubbing.
  const windows = [
    {id:"lanting-shenlong", name:"神龙本", medium:"墨迹摹本", x:2007, y:0, width:645, height:1190, columnX:2321},
    {id:"lanting-dingwu", name:"定武本", medium:"刻石拓本", x:15160, y:35, width:352, height:691, columnX:15333}
  ];
  const trigger = document.getElementById("archive-compare");
  const reader = document.getElementById("archive-viewer");
  const dialog = document.getElementById("passage-comparison");
  const plates = document.getElementById("passage-plates");
  const switches = dialog.querySelectorAll("[data-version]");
  let origin;

  function makePlate(view) {
    const roll = MuseumScrollEditions[view.id].rolls[0];
    const figure = document.createElement("figure");
    figure.dataset.work = view.id;
    const title = document.createElement("h3");
    title.textContent = view.name + " · " + view.medium;
    const paper = document.createElement("div");
    paper.className = "passage-paper";
    paper.style.setProperty("--paper-ratio", view.width / view.height);
    paper.style.setProperty("--column", 100 * (view.columnX - view.x) / view.width + "%");
    paper.setAttribute("role","img");
    paper.setAttribute("aria-label",view.name + "「是日也，天朗氣清，惠風和暢」及相邻字行");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "passage-retry";
    retry.textContent = "此图未载入，重新打开";
    retry.hidden = true;
    retry.onclick = () => figure.replaceWith(makePlate(view));
    for (const tile of roll.tiles) {
      if (tile.x + tile.width <= view.x || tile.x >= view.x + view.width) continue;
      const img = new Image();
      img.alt = "";
      img.draggable = false;
      img.style.left = 100 * (tile.x - view.x) / view.width + "%";
      img.style.top = -100 * view.y / view.height + "%";
      img.style.width = 100 * tile.width / view.width + "%";
      img.style.height = 100 * roll.height / view.height + "%";
      img.onerror = () => { retry.hidden = false; };
      img.src = tile.local;
      paper.append(img);
    }
    const caption = document.createElement("figcaption");
    const source = document.createElement("a");
    source.href = roll.source;
    source.target = "_blank";
    source.rel = "noopener";
    source.textContent = roll.credit;
    caption.append(source);
    figure.append(title, paper, retry, caption);
    return figure;
  }

  function select(id) {
    dialog.dataset.selected = id;
    for (const button of switches) button.setAttribute("aria-pressed", String(button.dataset.version === id));
  }
  function show(id) {
    if (!reader.open || trigger.hidden || !windows.some(view => view.id === id)) return false;
    if (!dialog.open) {
      plates.replaceChildren(...windows.map(makePlate));
      select(id);
      dialog.showModal();
    } else select(id);
    return true;
  }
  function hide() { if (dialog.open) dialog.close(); }
  for (const button of switches) button.addEventListener("click", () => {
    select(button.dataset.version);
    window.museumNavigation.remember();
  });
  trigger.addEventListener("click", () => window.museumNavigation.openComparison(origin));
  document.getElementById("passage-close").addEventListener("click", () => window.museumNavigation.closeComparison());
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    window.museumNavigation.closeComparison();
  });
  dialog.addEventListener("close", () => { if (!dialog.open) plates.replaceChildren(); });
  reader.addEventListener("close", () => { if (!reader.open && dialog.open) dialog.close(); });
  return {
    show, hide, get selected() { return dialog.open ? dialog.dataset.selected : null; },
    setWork(id) {
      if (dialog.open) dialog.close();
      origin = id;
      trigger.hidden = !windows.some(view => view.id === id);
    }
  };
})();
