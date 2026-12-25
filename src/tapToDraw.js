// "Tap-to-draw": with the freedraw tool, one click starts a stroke, moving the
// pointer (no button held) draws, and the next click (or Esc) ends it.
// Works by hiding the first click's pointerup and the second click's pointerdown
// from Excalidraw, which keeps listening to pointermove until it sees a pointerup.
export function attachTapToDraw(getApi, onDrawingChange) {
  let drawing = false;
  let swallowNextUp = false;
  let last = { clientX: 0, clientY: 0, pointerId: 1 };

  const isCanvas = (t) => t instanceof HTMLCanvasElement && t.closest(".excalidraw");
  const tool = () => getApi()?.getAppState().activeTool.type;
  const swallow = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
  const setDrawing = (v) => { drawing = v; onDrawingChange(v); };

  const onDown = (e) => {
    if (e.button !== 0 || e.pointerType === "touch" || e.pointerType === "pen") return;
    if (drawing) {
      // Second click: hide the press; its release ends the stroke normally.
      swallow(e);
      setDrawing(false);
      return;
    }
    if (tool() === "freedraw" && isCanvas(e.target)) {
      setDrawing(true);
      swallowNextUp = true; // keep the stroke alive after the first click
    }
  };

  const onUp = (e) => {
    if (swallowNextUp && e.button === 0) {
      swallowNextUp = false;
      swallow(e);
    }
  };

  const onMove = (e) => { last = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId }; };

  const endStroke = () => {
    swallowNextUp = false;
    setDrawing(false);
    window.dispatchEvent(new PointerEvent("pointerup", { ...last, button: 0, buttons: 0, pointerType: "mouse", bubbles: true }));
  };

  const onKey = (e) => {
    if (drawing && e.key === "Escape") { swallow(e); endStroke(); }
  };
  const onBlur = () => { if (drawing) endStroke(); };

  window.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("blur", onBlur);
  return () => {
    if (drawing) endStroke();
    window.removeEventListener("pointerdown", onDown, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("blur", onBlur);
  };
}
