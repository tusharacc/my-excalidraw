import { useEffect, useRef, useState } from "react";
import { Excalidraw, serializeAsJSON } from "@excalidraw/excalidraw";
import { attachTapToDraw } from "./tapToDraw.js";
import LatexDialog from "./latex/LatexDialog.jsx";
import { isMath, isLatexText } from "./latex/actions.js";

const SAVE_DELAY_MS = 600;

// One Excalidraw instance per page; remounted (via key) when the page changes.
export default function Canvas({ pageId, tapToDraw }) {
  const [initialData, setInitialData] = useState(undefined);
  const [drawing, setDrawing] = useState(false);
  const api = useRef(null);
  const [latexTarget, setLatexTarget] = useState(null);

  const selectedOne = () => {
    const a = api.current;
    if (!a) return null;
    const ids = Object.keys(a.getAppState().selectedElementIds || {});
    if (ids.length !== 1) return null;
    return a.getSceneElements().find((e) => e.id === ids[0]) || null;
  };

  const openLatex = () => {
    const el = selectedOne();
    if (isMath(el)) setLatexTarget({ kind: "math", el });
    else if (isLatexText(el) && !el.containerId) setLatexTarget({ kind: "text", el });
    else setLatexTarget({ kind: "new" });
  };

  // Double-click a LaTeX image to edit its source (instead of Excalidraw's image crop mode).
  useEffect(() => {
    const onDbl = (e) => {
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest(".excalidraw")) return;
      const el = selectedOne();
      if (!isMath(el)) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      setLatexTarget({ kind: "math", el });
    };
    window.addEventListener("dblclick", onDbl, true);
    return () => window.removeEventListener("dblclick", onDbl, true);
  }, []);

  useEffect(() => {
    if (!tapToDraw) return;
    return attachTapToDraw(() => api.current, setDrawing);
  }, [tapToDraw]);
  const pending = useRef(null); // { timer, scene }

  useEffect(() => {
    let alive = true;
    window.store.loadScene(pageId).then((scene) => {
      if (alive) setInitialData(scene ? { ...scene, scrollToContent: true } : { elements: [] });
    });
    return () => {
      alive = false;
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  function flush() {
    if (!pending.current) return;
    clearTimeout(pending.current.timer);
    window.store.saveScene(pageId, pending.current.scene);
    pending.current = null;
  }

  function handleChange(elements, appState, files) {
    const scene = JSON.parse(serializeAsJSON(elements, appState, files, "local"));
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = { scene, timer: setTimeout(flush, SAVE_DELAY_MS) };
  }

  useEffect(() => {
    window.addEventListener("beforeunload", flush);
    return () => window.removeEventListener("beforeunload", flush);
  });

  if (initialData === undefined) return <div className="empty">Loading…</div>;
  return (
    <>
      {drawing && <div className="drawing-pill">✏️ Drawing — click or Esc to finish</div>}
      <Excalidraw
        excalidrawAPI={(a) => (api.current = a)}
        initialData={initialData}
        onChange={handleChange}
        renderTopRightUI={() => (
          <button className="latex-btn" onClick={openLatex} title="Insert or edit LaTeX math (select a formula or LaTeX text first to edit it)">
            ∑ LaTeX
          </button>
        )}
      />
      {latexTarget && api.current && (
        <LatexDialog api={api.current} target={latexTarget} onClose={() => setLatexTarget(null)} />
      )}
    </>
  );
}
