"use strict";

function look(horizontal, vertical) {
  walkPlan = null;
  if (horizontal || vertical) museum?.interrupt();
  camera.yaw -= horizontal;
  camera.pitch = Math.max(-Math.PI/2, Math.min(Math.PI/2, camera.pitch + vertical));
  render();
}

let pointer = null;
window.museumLook = MuseumMouseLook(viewCanvas, {
  canStart: () => !!renderer && !inspection && !xrSession && !sceneInputBlocked(),
  dismissOverlay: dismissSceneOverlay,
  takeControl: () => { museum?.interrupt(); },
  releaseKeys: () => {
    held.clear();
    if (pointer && viewCanvas.hasPointerCapture(pointer.id)) viewCanvas.releasePointerCapture(pointer.id);
    pointer = null;
    if (handscrollDrag && handscrollHandle.hasPointerCapture(handscrollDrag.id)) {
      handscrollHandle.releasePointerCapture(handscrollDrag.id);
    }
    handscrollDrag = null;
  },
  rotate: (dx,dy) => look(dx*0.005,-dy*0.005),
});
viewCanvas.addEventListener("pointerdown", event => {
  if (sceneInputBlocked() || pointer || event.button !== 0 || (event.pointerType === "mouse" && !inspection)) return;
  pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
  viewCanvas.setPointerCapture(pointer.id);
  viewCanvas.focus({preventScroll: true});
});
viewCanvas.addEventListener("pointermove", event => {
  if (!pointer || event.pointerId !== pointer.id) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (inspection && inspection.phase !== "viewing") {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    return;
  }
  if (inspection) {
    const span = inspectionSpan(viewCanvas.clientWidth,viewCanvas.clientHeight);
    camera.x -= dx * span.width / viewCanvas.clientWidth;
    camera.z -= dy * span.height / viewCanvas.clientHeight;
    clampInspectionCenter();
    render();
  } else {
    look(dx*0.005,-dy*0.005);
  }
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
function releaseLookPointer(event) {
  if (pointer?.id === event.pointerId) pointer = null;
}
viewCanvas.addEventListener("lostpointercapture", releaseLookPointer);
viewCanvas.addEventListener("pointercancel", releaseLookPointer);

function move(forward, sideways) {
  if ((!forward && !sideways) || (inspection && inspection.phase !== "viewing")) return;
  const diagonal = forward && sideways ? Math.SQRT1_2 : 1;
  if (inspection) {
    camera.x += sideways * diagonal * 0.48;
    camera.z -= forward * diagonal * 0.48;
    clampInspectionCenter();
    return;
  }
  const heading = camera.yaw;
  const dx = (Math.cos(heading)*sideways - Math.sin(heading)*forward)*diagonal;
  const dz = -(Math.sin(heading)*sideways + Math.cos(heading)*forward)*diagonal;
  const nextX = camera.x + dx;
  const nextZ = camera.z + dz;
  if (forward > 0 && camera.pitch <= -0.48) {
    const blocked = (museum?.scrollBounds() || []).find(({left,right,back,front}) =>
      nextX > left && nextX < right && nextZ > back && nextZ < front);
    if (blocked) {
      openScrollOverhead(blocked.item);
      return;
    }
  }
  if (atFloor(nextX,camera.z)) camera.x = nextX;
  if (atFloor(camera.x,nextZ)) camera.z = nextZ;
}

const moveKeys = {w: [1,0], a: [0,-1], s: [-1,0], d: [0,1]};
const arrowKeys = {ArrowUp: "w", ArrowLeft: "a", ArrowDown: "s", ArrowRight: "d"};
const keyboardInput = event => "key:" + (event.code || event.key.toLowerCase());
const pointerInput = event => "pointer:" + event.pointerId;

window.addEventListener("keydown", event => {
  if (sceneInputBlocked() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      event.target?.closest?.("select,input,textarea,[contenteditable]")) return;
  const direction = arrowKeys[event.key] || event.key.toLowerCase();
  const turning = ["q","e","r","f"].includes(direction);
  if (turning && (document.activeElement !== viewCanvas || inspection || xrSession)) return;
  if (!turning && !Object.hasOwn(moveKeys, direction)) return;
  event.preventDefault();
  if ((inspection && inspection.phase !== "viewing") || (event.repeat && !held.has(keyboardInput(event)))) return;
  walkPlan = null;
  museum?.interrupt();
  held.set(keyboardInput(event), direction);
  animate();
});
window.addEventListener("keyup", event => held.delete(keyboardInput(event)));
window.addEventListener("blur", () => held.clear());

document.querySelectorAll("[data-walk]").forEach(button => {
  const key = button.dataset.walk;
  const release = event => held.delete(pointerInput(event));
  button.addEventListener("pointerdown", event => {
    if (sceneInputBlocked() || event.button !== 0 || (inspection && inspection.phase !== "viewing")) return;
    button.setPointerCapture(event.pointerId);
    walkPlan = null;
    const [forward, side] = moveKeys[key];
    museum?.interrupt();
    held.set(pointerInput(event), key);
    move(forward*0.12, side*0.12);
    animate();
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("click", event => {
    if (sceneInputBlocked() || event.detail !== 0 || (inspection && inspection.phase !== "viewing")) return;
    walkPlan = null;
    const [forward, side] = moveKeys[key];
    move(forward*0.28, side*0.28);
    render();
  });
});

