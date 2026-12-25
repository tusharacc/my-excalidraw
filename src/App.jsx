import { useEffect, useState } from "react";
import Canvas from "./Canvas.jsx";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function EditableName({ value, onRename, className }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editing)
    return (
      <span className={className} title="Double-click to rename" onDoubleClick={() => { setDraft(value); setEditing(true); }}>
        {value}
      </span>
    );
  const commit = () => {
    setEditing(false);
    const v = draft.trim();
    if (v && v !== value) onRename(v);
  };
  return (
    <input
      className="rename"
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
    />
  );
}

export default function App() {
  const [index, setIndex] = useState(null);
  const [active, setActive] = useState(null); // { projectId, pageId }
  const [expanded, setExpanded] = useState({});
  const [tapToDraw, setTapToDraw] = useState(() => localStorage.getItem("tapToDraw") !== "false");
  const toggleTapToDraw = (v) => { setTapToDraw(v); localStorage.setItem("tapToDraw", String(v)); };
  const [autoLatex, setAutoLatex] = useState(() => localStorage.getItem("autoLatex") !== "false");
  const toggleAutoLatex = (v) => { setAutoLatex(v); localStorage.setItem("autoLatex", String(v)); };

  useEffect(() => {
    window.store.loadIndex().then((idx) => {
      setIndex(idx);
      const p = idx.projects[0];
      if (p) {
        setExpanded({ [p.id]: true });
        if (p.pages[0]) setActive({ projectId: p.id, pageId: p.pages[0].id });
      }
    });
  }, []);

  const update = (fn) => {
    setIndex((prev) => {
      const next = fn(structuredClone(prev));
      window.store.saveIndex(next);
      return next;
    });
  };

  const newProject = () => {
    const project = { id: uid(), name: `Project ${index.projects.length + 1}`, pages: [{ id: uid(), name: "Page 1" }] };
    update((idx) => { idx.projects.push(project); return idx; });
    setExpanded((e) => ({ ...e, [project.id]: true }));
    setActive({ projectId: project.id, pageId: project.pages[0].id });
  };

  const newPage = (projectId) => {
    const page = { id: uid(), name: "" };
    update((idx) => {
      const p = idx.projects.find((x) => x.id === projectId);
      page.name = `Page ${p.pages.length + 1}`;
      p.pages.push(page);
      return idx;
    });
    setExpanded((e) => ({ ...e, [projectId]: true }));
    setActive({ projectId, pageId: page.id });
  };

  const renameProject = (id, name) => update((idx) => { idx.projects.find((p) => p.id === id).name = name; return idx; });
  const renamePage = (pid, id, name) =>
    update((idx) => { idx.projects.find((p) => p.id === pid).pages.find((pg) => pg.id === id).name = name; return idx; });

  const deleteProject = (project) => {
    if (!confirm(`Delete project "${project.name}" and all its pages?`)) return;
    window.store.deleteScenes(project.pages.map((p) => p.id));
    update((idx) => { idx.projects = idx.projects.filter((p) => p.id !== project.id); return idx; });
    if (active?.projectId === project.id) setActive(null);
  };

  const deletePage = (project, page) => {
    if (!confirm(`Delete page "${page.name}"?`)) return;
    window.store.deleteScenes([page.id]);
    update((idx) => {
      const p = idx.projects.find((x) => x.id === project.id);
      p.pages = p.pages.filter((pg) => pg.id !== page.id);
      return idx;
    });
    if (active?.pageId === page.id) setActive(null);
  };

  if (!index) return <div className="empty">Loading…</div>;

  const activeProject = index.projects.find((p) => p.id === active?.projectId);
  const activePage = activeProject?.pages.find((p) => p.id === active?.pageId);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <strong>Projects</strong>
          <button onClick={newProject} title="New project">+ New</button>
        </div>
        <div className="tree">
          {index.projects.length === 0 && <div className="hint">No projects yet. Click “+ New”.</div>}
          {index.projects.map((project) => (
            <div key={project.id} className="project">
              <div className="row project-row" onClick={() => setExpanded((e) => ({ ...e, [project.id]: !e[project.id] }))}>
                <span className="caret">{expanded[project.id] ? "▾" : "▸"}</span>
                <EditableName className="name" value={project.name} onRename={(n) => renameProject(project.id, n)} />
                <span className="actions">
                  <button onClick={(e) => { e.stopPropagation(); newPage(project.id); }} title="New page">＋</button>
                  <button onClick={(e) => { e.stopPropagation(); deleteProject(project); }} title="Delete project">✕</button>
                </span>
              </div>
              {expanded[project.id] &&
                project.pages.map((page) => (
                  <div
                    key={page.id}
                    className={`row page-row ${active?.pageId === page.id ? "active" : ""}`}
                    onClick={() => setActive({ projectId: project.id, pageId: page.id })}
                  >
                    <EditableName className="name" value={page.name} onRename={(n) => renamePage(project.id, page.id, n)} />
                    <span className="actions">
                      <button onClick={(e) => { e.stopPropagation(); deletePage(project, page); }} title="Delete page">✕</button>
                    </span>
                  </div>
                ))}
            </div>
          ))}
        </div>
        <label className="toggle" title="With the pencil tool: click once to start drawing, move to draw, click again (or Esc) to stop">
          <input type="checkbox" checked={tapToDraw} onChange={(e) => toggleTapToDraw(e.target.checked)} />
          Tap-to-draw (no need to hold)
        </label>
        <label className="toggle" title="Render text containing \( \), \[ \] or $ $ as math when a page opens or when you finish editing the text">
          <input type="checkbox" checked={autoLatex} onChange={(e) => toggleAutoLatex(e.target.checked)} />
          Auto-render LaTeX
        </label>
        <div className="sidebar-footer">
          <span>Double-click a name to rename</span>
          <button onClick={() => window.store.revealData()} title="Open data folder">📁</button>
        </div>
      </aside>
      <main className="canvas">
        {activePage ? (
          <>
            <div className="crumb">{activeProject.name} / {activePage.name}</div>
            <Canvas key={activePage.id} pageId={activePage.id} tapToDraw={tapToDraw} autoLatex={autoLatex} />
          </>
        ) : (
          <div className="empty">Select or create a page</div>
        )}
      </main>
    </div>
  );
}
