// Scene operations for LaTeX math elements (image elements with customData.latex).
import { convertToExcalidrawElements, CaptureUpdateAction, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import { hasLatex } from "./tex.js";

const loadRenderer = () => import("./render.js");
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const isMath = (el) => el?.type === "image" && !!el.customData?.latex;
export const isLatexText = (el) => el?.type === "text" && !el.isDeleted && hasLatex(el.text);

/** Build an image element for `source`; x/y default to the viewport centre. */
async function buildMath(api, source, { fontSize, color, x, y, base }) {
  const { renderLatex } = await loadRenderer();
  const r = renderLatex(source, { fontSize, color });
  const fileId = `latex-${rid()}`;
  api.addFiles([{ id: fileId, dataURL: r.dataURL, mimeType: "image/svg+xml", created: Date.now() }]);
  if (x == null) {
    const s = api.getAppState();
    const c = viewportCoordsToSceneCoords({ clientX: s.offsetLeft + s.width / 2, clientY: s.offsetTop + s.height / 2 }, s);
    x = c.x - r.width / 2;
    y = c.y - r.height / 2;
  }
  const [el] = convertToExcalidrawElements([{ type: "image", fileId, x, y, width: r.width, height: r.height }]);
  return {
    ...el,
    status: "saved",
    angle: base?.angle ?? 0,
    groupIds: base?.groupIds ?? [],
    frameId: base?.frameId ?? null,
    opacity: base?.opacity ?? 100,
    customData: { latex: { source, fontSize, color, width: r.width } },
  };
}

/** Replace elements in place (keeps z-order), as one undoable step, and select the new ones. */
function commit(api, replacements, added = []) {
  const out = [];
  for (const el of api.getSceneElementsIncludingDeleted()) {
    const next = replacements.get(el.id);
    if (!next) { out.push(el); continue; }
    out.push({ ...el, isDeleted: true, version: el.version + 1, versionNonce: Math.floor(Math.random() * 2 ** 31), updated: Date.now() });
    out.push(next);
  }
  out.push(...added);
  const selected = [...replacements.values(), ...added];
  api.updateScene({
    elements: out,
    appState: { selectedElementIds: Object.fromEntries(selected.map((e) => [e.id, true])) },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}

export async function insertMath(api, source) {
  const s = api.getAppState();
  const el = await buildMath(api, source, { fontSize: s.currentItemFontSize || 20, color: s.currentItemStrokeColor || "#1e1e1e" });
  commit(api, new Map(), [el]);
}

/** Re-render an existing math element, keeping position and any resize the user did. */
export async function updateMath(api, el, source) {
  const { fontSize, color, width } = el.customData.latex;
  const effectiveSize = width ? fontSize * (el.width / width) : fontSize;
  const next = await buildMath(api, source, { fontSize: effectiveSize, color, x: el.x, y: el.y, base: el });
  commit(api, new Map([[el.id, next]]));
}

export async function textToMath(api, textEl, source = textEl.text) {
  const next = await buildMath(api, source, { fontSize: textEl.fontSize, color: textEl.strokeColor, x: textEl.x, y: textEl.y, base: textEl });
  commit(api, new Map([[textEl.id, next]]));
}

export function mathToText(api, el) {
  const { source, fontSize, color, width } = el.customData.latex;
  const size = width ? Math.round(fontSize * (el.width / width)) : fontSize;
  const [text] = convertToExcalidrawElements([{ type: "text", x: el.x, y: el.y, text: source, fontSize: size, strokeColor: color }]);
  commit(api, new Map([[el.id, { ...text, angle: el.angle, groupIds: el.groupIds, frameId: el.frameId }]]));
}

export const latexTextsOnPage = (api) =>
  api.getSceneElements().filter((e) => isLatexText(e) && !e.containerId);

/** Convert every free-standing text element containing LaTeX on the page. */
export async function renderAllOnPage(api) {
  const texts = latexTextsOnPage(api);
  const replacements = new Map();
  const errors = [];
  for (const t of texts) {
    try {
      replacements.set(t.id, await buildMath(api, t.text, { fontSize: t.fontSize, color: t.strokeColor, x: t.x, y: t.y, base: t }));
    } catch (e) {
      errors.push(`"${t.text.slice(0, 40)}…": ${e.message}`);
    }
  }
  if (replacements.size) commit(api, replacements);
  return { converted: replacements.size, errors };
}
