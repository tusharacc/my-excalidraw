const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");

// Keep data in a fixed folder (~/Library/Application Support/my-excalidraw) no matter
// what the app is named, so renaming/reinstalling the app never loses projects.
app.setName("My Excalidraw");
app.setPath("userData", process.env.MY_EXCALIDRAW_DATA || path.join(app.getPath("appData"), "my-excalidraw"));

const dataDir = () => path.join(app.getPath("userData"), "data");
const indexFile = () => path.join(dataDir(), "index.json");
const sceneFile = (pageId) => path.join(dataDir(), "scenes", `${pageId.replace(/[^a-zA-Z0-9_-]/g, "")}.json`);

function ensureDirs() {
  fs.mkdirSync(path.join(dataDir(), "scenes"), { recursive: true });
}

function writeAtomic(file, data) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

ipcMain.handle("index:load", () => {
  ensureDirs();
  if (!fs.existsSync(indexFile())) return { projects: [] };
  return JSON.parse(fs.readFileSync(indexFile(), "utf8"));
});

ipcMain.handle("index:save", (_e, index) => {
  ensureDirs();
  writeAtomic(indexFile(), JSON.stringify(index, null, 2));
  return true;
});

ipcMain.handle("scene:load", (_e, pageId) => {
  const f = sceneFile(pageId);
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, "utf8"));
});

ipcMain.handle("scene:save", (_e, pageId, scene) => {
  ensureDirs();
  writeAtomic(sceneFile(pageId), JSON.stringify(scene));
  return true;
});

ipcMain.handle("scene:delete", (_e, pageIds) => {
  for (const id of pageIds) {
    const f = sceneFile(id);
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  return true;
});

ipcMain.handle("data:reveal", () => shell.openPath(dataDir()));

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: "My Excalidraw",
    show: !process.env.MY_EXCALIDRAW_TEST, // test runs open the window without stealing focus
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  // Surface renderer errors in the terminal for debugging
  win.webContents.on("console-message", (e) => {
    if (e.level === "error" || e.level === "warning") console.log(`[renderer:${e.level}]`, e.message);
  });
  win.webContents.on("preload-error", (_e, p, err) => console.error("[preload-error]", p, err));
  // Open external links in the default browser, not inside the app
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  if (process.env.MY_EXCALIDRAW_TEST) win.showInactive();
  if (process.env.VITE_DEV_SERVER_URL) win.loadURL(process.env.VITE_DEV_SERVER_URL);
  else win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
}

app.whenReady().then(() => {
  if (process.platform === "darwin" && !app.isPackaged) app.dock.setIcon(path.join(__dirname, "..", "build", "icon.png"));
  createWindow();
  app.on("activate", () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});
app.on("window-all-closed", () => process.platform !== "darwin" && app.quit());
