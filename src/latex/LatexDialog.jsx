import { useEffect, useRef, useState } from "react";
import { insertMath, updateMath, textToMath, mathToText, renderAllOnPage, latexTextsOnPage } from "./actions.js";

const EXAMPLE = "X \\rightarrow A";

/** target: { kind: "new" } | { kind: "math", el } | { kind: "text", el } */
export default function LatexDialog({ api, target, onClose }) {
  const initial = target.kind === "math" ? target.el.customData.latex.source : target.kind === "text" ? target.el.text : "";
  const [source, setSource] = useState(initial);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const pageCount = latexTextsOnPage(api).length;
  const textarea = useRef(null);

  useEffect(() => { textarea.current?.focus(); }, []);

  useEffect(() => {
    if (!source.trim()) { setPreview(null); setError(null); return; }
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const { renderLatex } = await import("./render.js");
        const r = renderLatex(source, { fontSize: 22, color: "#1e1e1e" });
        if (alive) { setPreview(r); setError(null); }
      } catch (e) {
        if (alive) { setPreview(null); setError(e.message); }
      }
    }, 150);
    return () => { alive = false; clearTimeout(t); };
  }, [source]);

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); onClose(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const submit = () => {
    if (!source.trim() || error) return;
    if (target.kind === "math") return run(() => updateMath(api, target.el, source));
    if (target.kind === "text") return run(() => textToMath(api, target.el, source));
    return run(() => insertMath(api, source));
  };

  const renderAll = async () => {
    setBusy(true);
    const { converted, errors } = await renderAllOnPage(api);
    setBusy(false);
    if (errors.length) setMessage(`Converted ${converted}. Failed: ${errors.join("; ")}`);
    else onClose();
  };

  const onKeyDown = (e) => {
    e.stopPropagation(); // keep Excalidraw shortcuts out of the dialog
    if (e.key === "Escape") onClose();
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
  };

  const title = target.kind === "math" ? "Edit LaTeX" : target.kind === "text" ? "Render text as LaTeX" : "Insert LaTeX";
  const action = target.kind === "math" ? "Update" : target.kind === "text" ? "Render" : "Insert";

  return (
    <div className="latex-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="latex-dialog" onKeyDown={onKeyDown}>
        <div className="latex-title">{title}</div>
        <textarea
          ref={textarea}
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder={`Pure LaTeX, e.g. ${EXAMPLE}\nor text with math: for every \\(X \\rightarrow A\\) …`}
          spellCheck={false}
          rows={5}
        />
        <div className="latex-preview">
          {error ? <span className="latex-error">⚠ {error}</span>
            : preview ? <img src={preview.dataURL} style={{ width: preview.width, height: preview.height, maxWidth: "100%" }} alt="preview" />
            : <span className="latex-hint">Preview appears here</span>}
        </div>
        {message && <div className="latex-error">{message}</div>}
        <div className="latex-actions">
          {pageCount > 0 && target.kind === "new" && (
            <button onClick={renderAll} disabled={busy} title="Convert every text element on this page that contains \( \), \[ \] or $ $ math">
              Render all LaTeX text on page ({pageCount})
            </button>
          )}
          {target.kind === "math" && (
            <button onClick={() => run(() => mathToText(api, target.el))} disabled={busy}>Convert to text</button>
          )}
          <span className="spacer" />
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={submit} disabled={busy || !source.trim() || !!error} title="⌘↵">
            {action}
          </button>
        </div>
      </div>
    </div>
  );
}
