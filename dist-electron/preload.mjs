"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("leaForge", {
  openFileDialog: () => electron.ipcRenderer.invoke("fs:openFileDialog"),
  openFolderDialog: () => electron.ipcRenderer.invoke("fs:openFolderDialog"),
  readDir: (dirPath) => electron.ipcRenderer.invoke("fs:readDir", dirPath),
  readFile: (filePath) => electron.ipcRenderer.invoke("fs:readFile", filePath),
  saveFile: (payload) => electron.ipcRenderer.invoke("fs:saveFile", payload),
  saveFileAs: (payload) => electron.ipcRenderer.invoke("fs:saveFileAs", payload),
  createEntry: (payload) => electron.ipcRenderer.invoke("fs:createEntry", payload),
  renameEntry: (payload) => electron.ipcRenderer.invoke("fs:renameEntry", payload),
  deleteEntry: (targetPath) => electron.ipcRenderer.invoke("fs:deleteEntry", targetPath),
  getSettings: () => electron.ipcRenderer.invoke("settings:get"),
  setSettings: (payload) => electron.ipcRenderer.invoke("settings:set", payload),
  getKeybindings: () => electron.ipcRenderer.invoke("keybindings:get"),
  setKeybindings: (payload) => electron.ipcRenderer.invoke("keybindings:set", payload),
  getRecentWorkspaces: () => electron.ipcRenderer.invoke("workspace:getRecents"),
  openRecentWorkspace: (workspacePath) => electron.ipcRenderer.invoke("workspace:openRecent", workspacePath),
  newWorkspaceWindow: () => electron.ipcRenderer.invoke("workspace:newWindow"),
  onMenuAction: (listener) => {
    const wrapped = (_event, action) => listener(action);
    electron.ipcRenderer.on("menu-action", wrapped);
    return () => electron.ipcRenderer.off("menu-action", wrapped);
  },
  onWorkspaceOpenPath: (listener) => {
    const wrapped = (_event, workspacePath) => listener(workspacePath);
    electron.ipcRenderer.on("workspace:open-path", wrapped);
    return () => electron.ipcRenderer.off("workspace:open-path", wrapped);
  }
});
