"use strict";

// The browser supplies unbounded movement when it grants pointer lock. A local
// page can also follow ordinary mouse movement when the host declines the lock.
window.MuseumMouseLook = function createMouseLook(canvas, controls) {
  const stage = canvas.closest(".stage");
  const toggle = document.getElementById("look-toggle");
  const reticle = document.getElementById("look-reticle");
  const guide = document.querySelector("#walking-guide .desktop-guide");
  const idleGuide = guide.textContent;
  let mode = "idle", attempt = 0, lastPointerType = "mouse";
  let deltaX = 0, deltaY = 0, frame = 0;
  const active = () => mode === "locked" || mode === "follow";

  function setMode(next) {
    mode = next;
    stage.dataset.look = mode;
    toggle.hidden = reticle.hidden = !active();
    guide.textContent = active() ? "移动鼠标环视 · 对准展签后单击" : idleGuide;
  }
  function clearMotion() {
    cancelAnimationFrame(frame);
    frame = deltaX = deltaY = 0;
  }
  function exit() {
    attempt++;
    controls.releaseKeys();
    if (mode !== "idle") {
      clearMotion();
      setMode("idle");
    }
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  function begin() {
    if (mode !== "idle" || !controls.canStart()) return;
    controls.takeControl();
    canvas.focus({preventScroll:true});
    const current = ++attempt;
    setMode("requesting");
    function follow() {
      if (attempt === current && mode === "requesting") setMode("follow");
    }
    if (!canvas.requestPointerLock) { follow(); return; }
    try {
      // Some browsers only signal the result through pointerlockchange/error.
      canvas.requestPointerLock()?.catch(follow);
    } catch { follow(); }
  }

  function applyMotion() {
    frame = 0;
    const dx = deltaX, dy = deltaY;
    deltaX = deltaY = 0;
    if (active() && (dx || dy)) controls.rotate(dx,dy);
  }
  function activateTarget() {
    cancelAnimationFrame(frame);
    applyMotion();
    const box = canvas.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
    const button = hit?.closest("#theme-markers button:not([hidden]), #scene-markers button:not([hidden])");
    if (button) {
      exit();
      button.click();
    }
  }
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === canvas) {
      if (mode === "idle") document.exitPointerLock();
      else setMode("locked");
    } else if (mode === "locked") exit();
  });
  document.addEventListener("pointerlockerror", () => {
    if (mode === "requesting") setMode("follow");
  });
  document.addEventListener("mousemove", event => {
    if (!active()) return;
    if (mode === "follow") {
      const box = canvas.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) return;
    }
    deltaX += event.movementX;
    deltaY += event.movementY;
    if (!frame && (deltaX || deltaY)) frame = requestAnimationFrame(applyMotion);
  });
  document.addEventListener("pointerdown", event => {
    lastPointerType = event.pointerType;
    if (mode === "idle") return;
    if (event.pointerType !== "mouse" ||
        (event.target !== canvas && event.target !== toggle && !event.target.closest(".scene-markers"))) exit();
  }, true);
  stage.addEventListener("click", event => {
    if (event.target === canvas && event.button === 0 && !active() && controls.dismissOverlay()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      canvas.focus({preventScroll:true});
      return;
    }
    if (event.button !== 0 || (event.pointerType || lastPointerType) !== "mouse") return;
    if (event.target !== canvas && !(active() && event.target.closest(".scene-markers"))) return;
    if (!controls.canStart()) return;
    if (active()) {
      event.stopPropagation();
      activateTarget();
    } else if (event.target === canvas) begin();
  }, true);
  canvas.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.repeat || event.defaultPrevented) return;
    if (!active() && controls.dismissOverlay()) { event.preventDefault(); return; }
    if (!controls.canStart()) return;
    event.preventDefault();
    if (active()) activateTarget();
    else begin();
  });
  toggle.addEventListener("click", () => { exit(); canvas.focus({preventScroll:true}); });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && mode !== "idle") {
      event.preventDefault();
      event.stopImmediatePropagation();
      exit();
    }
  }, true);
  document.addEventListener("focusin", event => {
    if (mode !== "idle" && event.target !== canvas && event.target !== toggle) exit();
  });
  window.addEventListener("blur",exit);
  document.addEventListener("visibilitychange", () => { if (document.hidden) exit(); });
  setMode("idle");
  return {exit, get active() { return active(); }};
};
