"use strict";

window.MuseumHUD = (() => {
  const panels = {};
  for (const [name, panelId] of [["tour", "tour-sheet"], ["work", "work-sheet"], ["menu", "game-menu"]]) {
    const button = document.getElementById(name + "-toggle");
    const panel = document.getElementById(panelId);
    panels[name] = {button, panel};
    button.addEventListener("click", () => active === name ? close() : show(name, button));
    panel.querySelector("[data-hud-close]")?.addEventListener("click", () => close());
  }
  let active = null, opener = null;
  function close(restoreFocus = true) {
    if (!active) return false;
    const {button, panel} = panels[active];
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    delete document.body.dataset.hud;
    active = null;
    if (restoreFocus) {
      const target = opener?.isConnected && opener.getClientRects().length ? opener : button;
      target.focus({preventScroll:true});
    }
    opener = null;
    return true;
  }
  function show(name, trigger) {
    const entry = panels[name];
    if (!entry || entry.button.hidden) return;
    close(false);
    window.museumLook?.exit();
    if (!document.getElementById("museum-map").hidden) document.getElementById("map-close").click();
    if (!document.getElementById("pocket-rubbing").hidden) closeRubbingGuide();
    if (!inspection && (walkPlan || museum?.traveling)) museum?.interrupt();
    active = name;
    opener = trigger || entry.button;
    document.body.dataset.hud = name;
    entry.button.setAttribute("aria-expanded", "true");
    entry.panel.hidden = false;
    entry.panel.scrollTop = 0;
    const focus = entry.panel.querySelector("[data-hud-close],button:not([hidden]):not(:disabled)");
    focus?.focus({preventScroll:true});
  }
  return {show, close, get open() { return active !== null; }};
})();
