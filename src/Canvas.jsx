import { useEffect, useRef, useState } from "react";
import { Excalidraw, serializeAsJSON } from "@excalidraw/excalidraw";
import { attachTapToDraw } from "./tapToDraw.js";

const SAVE_DELAY_MS = 600;

// One Excalidraw instance per page; remounted (via key) when the page changes.
export default function Canvas({ pageId, tapToDraw }) {
  const [initialData, setInitialData] = useState(undefined);
  const [drawing, setDrawing] = useState(false);
  const api = useRef(null);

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
      <Excalidraw excalidrawAPI={(a) => (api.current = a)} initialData={initialData} onChange={handleChange} />
    </>
  );
}
