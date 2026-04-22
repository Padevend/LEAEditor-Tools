/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

interface Window {
  leaForge: {
    openFileDialog: () => Promise<{ filePath: string; content: string } | null>
    openFolderDialog: () => Promise<string | null>
    readDir: (dirPath: string) => Promise<Array<{ name: string; path: string; type: 'file' | 'directory' }>>
    readFile: (filePath: string) => Promise<string>
    saveFile: (payload: { filePath?: string; content: string }) => Promise<string | null>
    saveFileAs: (payload: { suggestedName: string; content: string }) => Promise<string | null>
    createEntry: (payload: { parentPath: string; name: string; kind: 'file' | 'folder' }) => Promise<string>
    renameEntry: (payload: { targetPath: string; nextName: string }) => Promise<string>
    deleteEntry: (targetPath: string) => Promise<boolean>
    getSettings: () => Promise<{ theme: 'tokyo-night'; fontFamily: string; fontSize: number; autoSave: boolean; tabSize: number; lineHeight: number; minimap: boolean; wordWrap: 'off' | 'on'; smoothCaret: boolean }>
    setSettings: (payload: { theme: 'tokyo-night'; fontFamily: string; fontSize: number; autoSave: boolean; tabSize: number; lineHeight: number; minimap: boolean; wordWrap: 'off' | 'on'; smoothCaret: boolean }) => Promise<void>
    getKeybindings: () => Promise<{ newFile: string; openFile: string; openFolder: string; save: string; run: string; debug: string; toggleExplorer: string; quickOpen: string }>
    setKeybindings: (payload: { newFile: string; openFile: string; openFolder: string; save: string; run: string; debug: string; toggleExplorer: string; quickOpen: string }) => Promise<{ newFile: string; openFile: string; openFolder: string; save: string; run: string; debug: string; toggleExplorer: string; quickOpen: string }>
    getRecentWorkspaces: () => Promise<Array<{ path: string; openedAt: number }>>
    openRecentWorkspace: (workspacePath: string) => Promise<boolean>
    newWorkspaceWindow: () => Promise<boolean>
    onMenuAction: (listener: (action: string) => void) => () => void
    onWorkspaceOpenPath: (listener: (workspacePath: string) => void) => () => void
  }
}
