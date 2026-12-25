# My Excalidraw

A small macOS desktop app around [Excalidraw](https://github.com/excalidraw/excalidraw) for work pages and app wireframes.

- **Projects → pages**: create projects, each with multiple pages; double-click a name to rename
- **Autosave** to local JSON files (`~/Library/Application Support/my-excalidraw/data/`)
- **Tap-to-draw**: with the pencil tool, tap once to start, glide on the trackpad, tap again (or Esc) to finish — no need to hold the click
- **LaTeX math** (MathJax → SVG): notes containing `\( \)`, `\[ \]`, `$ $` or `$$ $$` render automatically
  when a page opens or when you finish editing them (sidebar toggle "Auto-render LaTeX"; plain text around the math is kept).
  **∑ LaTeX** button to insert formulas; double-click a formula to edit it or convert it back to text
- Works offline (fonts bundled)

## Tech stack

Electron 41 · React 18 · Vite · `@excalidraw/excalidraw` 0.18 · MathJax 3 (`mathjax-full`) · electron-builder

## Run in development

```bash
npm install
npm run dev        # Vite dev server (port 5173) + Electron with hot reload
# or
./start.sh         # install if needed, build, launch
```

## Build & install on macOS

```bash
npm run setup-signing   # once: creates a self-signed "My Excalidraw Local Signing" cert in your login keychain
npm run dist            # builds + signs release/My Excalidraw-<version>-arm64.dmg
npm run install-app     # installs to /Applications (find it with Cmd+Space)
```

The app is signed with a local self-signed certificate (valid signature, hardened runtime, no Apple Team ID).
To sign with an Apple Developer ID instead, set `MAC_SIGN_IDENTITY` to its name before `npm run dist`.

## Project layout

```
electron/main.cjs      main process: window + file storage over IPC
electron/preload.cjs   exposes window.store (load/save index and scenes)
src/App.jsx            sidebar: projects, pages, rename, delete
src/Canvas.jsx         one Excalidraw instance per page, debounced autosave
src/tapToDraw.js       click-to-start / click-to-stop freehand drawing
src/latex/             LaTeX: parsing (tex.js), MathJax SVG render (render.js), scene ops (actions.js), dialog
scripts/               icon generator, signing cert + afterSign hook, installer
build/                 app icon and macOS entitlements
```

## Data format

- `index.json` — `{ projects: [{ id, name, pages: [{ id, name }] }] }`
- `scenes/<pageId>.json` — standard Excalidraw scene JSON (can be opened at excalidraw.com)
