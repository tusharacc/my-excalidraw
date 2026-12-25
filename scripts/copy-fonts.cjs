// Copy Excalidraw fonts into public/ so the app works offline.
const fs = require("fs");
const path = require("path");
const src = path.join(__dirname, "..", "node_modules", "@excalidraw", "excalidraw", "dist", "prod", "fonts");
const dest = path.join(__dirname, "..", "public", "fonts");
if (!fs.existsSync(dest)) fs.cpSync(src, dest, { recursive: true });
