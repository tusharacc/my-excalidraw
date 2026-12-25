# Project: My Excalidraw

macOS desktop app wrapping Excalidraw for personal work pages and app wireframes.
Organizes drawings as **projects → pages** (renamable), autosaved to local JSON files.
Single user, local only: no backend, no auth, no network calls.

## Tech Stack

- **Runtime:** Electron 41 (main process CommonJS `.cjs`; renderer ESM)
- **UI:** React 18 + `@excalidraw/excalidraw` 0.18, plain CSS (`src/styles.css`)
- **Math:** MathJax 3 (`mathjax-full`) TeX → SVG, lazy-loaded chunk
- **Build:** Vite (renderer → `dist/`), electron-builder (→ `release/*.dmg`, arm64 only)
- **Package manager:** npm. All deps are `devDependencies` on purpose: Vite bundles
  React/Excalidraw into `dist/`, so nothing from `node_modules` ships in the app.
- **Tests:** none yet. Verification so far is manual plus ad-hoc CDP scripts (see Testing).

## Project Structure

```
electron/main.cjs        window, IPC handlers, file storage (atomic writes)
electron/preload.cjs     contextBridge → window.store {loadIndex, saveIndex, loadScene, saveScene, deleteScenes, revealData}
src/App.jsx              sidebar: projects/pages tree, create/rename (double-click)/delete, Tap-to-draw toggle
src/Canvas.jsx           one <Excalidraw> per page (remounted via key=pageId), 600ms debounced autosave, flush on unmount/beforeunload
src/tapToDraw.js         click-to-start/click-to-stop freedraw (see below)
src/latex/tex.js         detect \( \) \[ \] $ $$ delimiters; mixed text → one TeX expr (\text{} + array rows)
src/latex/render.js      MathJax → self-contained SVG data URL (lazy import)
src/latex/actions.js     insert/update/text↔math/render-all scene ops (one undo step each)
src/latex/LatexDialog.jsx  source editor with live preview
scripts/copy-fonts.cjs   copies Excalidraw fonts into public/fonts (offline use); runs on postinstall/build
scripts/make-icon.py     generates build/icon.png + build/icon.icns (PIL + sips + iconutil)
scripts/create-signing-cert.sh  one-time self-signed code-signing cert in login keychain
scripts/sign-mac.cjs     electron-builder afterSign hook: inside-out codesign with that cert
scripts/install-mac.sh   mounts DMG, gracefully quits running app, copies to /Applications, reindexes Spotlight
build/                   icon + entitlements.mac.plist (source files, un-ignored in .gitignore)
```

## Commands

```bash
npm install              # also copies fonts
npm run dev              # Vite on :5173 + Electron (VITE_DEV_SERVER_URL)
npm start / ./start.sh   # build renderer, launch Electron from dist/
npm run setup-signing    # once per machine
npm run dist             # build + sign DMG into release/
npm run install-app      # install latest DMG into /Applications
```

## Data & Persistence (do not break)

- Location: `~/Library/Application Support/my-excalidraw/data/`. The path is **pinned** in
  `main.cjs` via `app.setPath("userData", ...)` so renaming the app/productName never
  orphans user data. Changing this path loses the user's projects.
- `index.json`: `{ projects: [{ id, name, pages: [{ id, name }] }] }`
- `scenes/<pageId>.json`: Excalidraw scene from `serializeAsJSON(..., "local")`.
- Page ids are sanitized before use as filenames. Writes go to `.tmp` and then rename.
- Before any change touching storage, back up the data folder and diff it afterwards.

## Tap-to-draw (src/tapToDraw.js)

Excalidraw's freedraw keeps listening to `pointermove` on `window` until it sees a
`pointerup`, and doesn't check `event.buttons`. In window **capture** phase we swallow the
first click's `pointerup` (stroke stays alive while the finger glides) and the second
click's `pointerdown` (its `pointerup` then ends the stroke). Esc/blur dispatch a synthetic
`pointerup`. It only acts on the `freedraw` tool over the Excalidraw canvas, mouse pointers
only (touch/pen untouched). Re-check this after upgrading `@excalidraw/excalidraw`.

## LaTeX (src/latex/)

- A formula is an Excalidraw **image** element (SVG file) with `customData.latex = { source, fontSize, color, width }`.
  `width` is the rendered width, used to keep the user's resize scale when re-rendering.
- Source without delimiters = pure LaTeX (dialog). With delimiters = mixed text: plain parts → `\text{}`;
  `\ ^ ~` can't go in `\text{}` and are emitted as `\unicode{…}`. Single `$` needs non-space inside both ends (skips "$5 and $10").
- SVG sizing: viewBox units are 1/1000 em → px = units/1000 × fontSize; intrinsic size ×4 for crisp zoom.
- `vite.config.js` defines `PACKAGE_VERSION`: without it mathjax-full calls `eval("require")` and crashes in the renderer.
- Double-click on a math image is intercepted in window capture phase (otherwise Excalidraw opens image crop).
- Render-all skips text bound inside containers (`containerId`).
- Auto-render (sidebar toggle, `localStorage.autoLatex`, default on), in `Canvas.jsx` `watchLatex`: the first `onChange`
  after load runs render-all; when `appState.editingTextElement` goes from set → null, that text is converted.
  Work is deferred with `setTimeout` (never update the scene inside `onChange`) and guarded by a busy flag.

## Signing

- Signed with a self-signed **"My Excalidraw Local Signing"** cert (no Team ID, not notarized).
  electron-builder rejects untrusted identities, so `build.mac.identity` is `null` and
  `scripts/sign-mac.cjs` signs via `codesign` in `afterSign`.
- Hardened runtime. Entitlements: allow-jit, allow-unsigned-executable-memory,
  disable-library-validation (needed because the self-signed cert has no Team ID).
- Override identity with `MAC_SIGN_IDENTITY` (e.g. a Developer ID later; notarization not set up).
- Verify: `codesign --verify --deep --strict "/Applications/My Excalidraw.app"`.

## Testing

Debug/test env vars in `main.cjs`:
- `MY_EXCALIDRAW_DATA=<dir>`: use an isolated data folder (never test against real data)
- `MY_EXCALIDRAW_TEST=1`: open the window with `showInactive()` (doesn't steal focus)

Renderer warnings/errors are forwarded to the main-process stdout. For automated checks,
launch with `--remote-debugging-port=<port>` and drive it via CDP (`Runtime.evaluate`,
`Input.dispatchMouseEvent`). Select tools by clicking `[data-testid=toolbar-freedraw]`
(synthetic key shortcuts don't reach Excalidraw). Assert on the saved scene JSON.

## Conventions

- Commits: `type(scope): description` (feat, fix, refactor, docs, chore, ...).
- Keep the main process minimal and sandbox-friendly: `contextIsolation: true`,
  `nodeIntegration: false`, all FS access through the preload `window.store` API.
- External links open in the default browser (`setWindowOpenHandler`).

## Ideas / Not done

- iPhone access (considered: Mac app serving a PIN-protected LAN web UI; deferred)
- Apple Developer ID signing + notarization
- Unit tests for tapToDraw, latex/tex.js and storage handlers
