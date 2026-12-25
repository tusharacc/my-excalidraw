const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("store", {
  loadIndex: () => ipcRenderer.invoke("index:load"),
  saveIndex: (index) => ipcRenderer.invoke("index:save", index),
  loadScene: (pageId) => ipcRenderer.invoke("scene:load", pageId),
  saveScene: (pageId, scene) => ipcRenderer.invoke("scene:save", pageId, scene),
  deleteScenes: (pageIds) => ipcRenderer.invoke("scene:delete", pageIds),
  revealData: () => ipcRenderer.invoke("data:reveal"),
});
