const { contextBridge, ipcRenderer } = require("electron");

// Minimal, safe bridge. Web content stays sandboxed (no node access).
contextBridge.exposeInMainWorld("pharmacy", {
  isDesktop: true,
  restart: () => ipcRenderer.send("app:restart"),
  // Thermal printing (main process owns the printers).
  listPrinters: () => ipcRenderer.invoke("printers:list"),
  getPrintSettings: () => ipcRenderer.invoke("printers:get-settings"),
  setPrintSettings: (settings) => ipcRenderer.invoke("printers:set-settings", settings),
  printImage: (dataUrl, options) => ipcRenderer.invoke("print:image", dataUrl, options || {}),
});
