"use strict";

function updateHomeProgress() {
  let finished = 0;
  let all = 0;
  document.querySelectorAll("[data-progress]").forEach((card) => {
    const total = Number(card.dataset.total);
    const entry = window.archiveProgress.get(card.dataset.progress);
    const count = Math.max(0, Math.min(total, Number(entry.completed) || 0));
    all += total;
    finished += count;
    card.querySelector(".card-progress").textContent = count
      ? (count === total ? "已完成" : `已完成 ${count} / ${total}`)
      : "";
  });
  const progress = document.querySelector("#overall-progress");
  progress.textContent = `已完成 ${finished} / ${all}`;
  progress.hidden = finished === 0;
}

updateHomeProgress();
window.addEventListener("pageshow", updateHomeProgress);
