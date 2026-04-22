import { ipcRenderer, contextBridge } from 'electron'

contextBridge.exposeInMainWorld('leaForge', {
  openFileDialog: () => ipcRenderer.invoke('fs:openFileDialog') as Promise<{ filePath: string; content: string } | null>,
  openFolderDialog: () => ipcRenderer.invoke('fs:openFolderDialog') as Promise<string | null>,
  readDir: (dirPath: string) => ipcRenderer.invoke('fs:readDir', dirPath) as Promise<Array<{ name: string; path: string; type: 'file' | 'directory' }>>,
  readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath) as Promise<string>,
  saveFile: (payload: { filePath?: string; content: string }) => ipcRenderer.invoke('fs:saveFile', payload) as Promise<string | null>,
  saveFileAs: (payload: { suggestedName: string; content: string }) => ipcRenderer.invoke('fs:saveFileAs', payload) as Promise<string | null>,
  createEntry: (payload: { parentPath: string; name: string; kind: 'file' | 'folder' }) => ipcRenderer.invoke('fs:createEntry', payload) as Promise<string>,
  renameEntry: (payload: { targetPath: string; nextName: string }) => ipcRenderer.invoke('fs:renameEntry', payload) as Promise<string>,
  deleteEntry: (targetPath: string) => ipcRenderer.invoke('fs:deleteEntry', targetPath) as Promise<boolean>,
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<{ theme: 'tokyo-night'; fontFamily: string; fontSize: number; autoSave: boolean; tabSize: number; lineHeight: number; minimap: boolean; wordWrap: 'off' | 'on'; smoothCaret: boolean }>,
  setSettings: (payload: { theme: 'tokyo-night'; fontFamily: string; fontSize: number; autoSave: boolean; tabSize: number; lineHeight: number; minimap: boolean; wordWrap: 'off' | 'on'; smoothCaret: boolean }) => ipcRenderer.invoke('settings:set', payload),
  getKeybindings: () => ipcRenderer.invoke('keybindings:get') as Promise<{ newFile: string; openFile: string; openFolder: string; save: string; run: string; debug: string; toggleExplorer: string; quickOpen: string }>,
  setKeybindings: (payload: { newFile: string; openFile: string; openFolder: string; save: string; run: string; debug: string; toggleExplorer: string; quickOpen: string }) => ipcRenderer.invoke('keybindings:set', payload) as Promise<{ newFile: string; openFile: string; openFolder: string; save: string; run: string; debug: string; toggleExplorer: string; quickOpen: string }>,
  getRecentWorkspaces: () => ipcRenderer.invoke('workspace:getRecents') as Promise<Array<{ path: string; openedAt: number }>>,
  openRecentWorkspace: (workspacePath: string) => ipcRenderer.invoke('workspace:openRecent', workspacePath) as Promise<boolean>,
  newWorkspaceWindow: () => ipcRenderer.invoke('workspace:newWindow') as Promise<boolean>,
  onMenuAction: (listener: (action: string) => void) => {
    const wrapped = (_event: unknown, action: string) => listener(action)
    ipcRenderer.on('menu-action', wrapped)
    return () => ipcRenderer.off('menu-action', wrapped)
  },
  onWorkspaceOpenPath: (listener: (workspacePath: string) => void) => {
    const wrapped = (_event: unknown, workspacePath: string) => listener(workspacePath)
    ipcRenderer.on('workspace:open-path', wrapped)
    return () => ipcRenderer.off('workspace:open-path', wrapped)
  },
})
