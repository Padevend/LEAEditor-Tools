import type { KeybindingMap, RecentWorkspace, Settings } from '@shared/types/ide'

export type Bridge = {
  openFileDialog: () => Promise<{ filePath: string; content: string } | null>
  openFolderDialog: () => Promise<string | null>
  readDir: (dirPath: string) => Promise<Array<{ name: string; path: string; type: 'file' | 'directory' }>>
  readFile: (filePath: string) => Promise<string>
  saveFile: (payload: { filePath?: string; content: string }) => Promise<string | null>
  saveFileAs: (payload: { suggestedName: string; content: string }) => Promise<string | null>
  createEntry: (payload: { parentPath: string; name: string; kind: 'file' | 'folder' }) => Promise<string>
  renameEntry: (payload: { targetPath: string; nextName: string }) => Promise<string>
  deleteEntry: (targetPath: string) => Promise<boolean>
  getSettings: () => Promise<Settings>
  setSettings: (payload: Settings) => Promise<void>
  getKeybindings: () => Promise<KeybindingMap>
  setKeybindings: (payload: KeybindingMap) => Promise<KeybindingMap>
  getRecentWorkspaces: () => Promise<RecentWorkspace[]>
  openRecentWorkspace: (workspacePath: string) => Promise<boolean>
  newWorkspaceWindow: () => Promise<boolean>
  onMenuAction: (listener: (action: string) => void) => () => void
  onWorkspaceOpenPath: (listener: (workspacePath: string) => void) => () => void
}

const defaultSettings: Settings = {
  theme: 'tokyo-night',
  fontFamily: 'Fira Code',
  fontSize: 14,
  autoSave: false,
  tabSize: 2,
  lineHeight: 1.6,
  minimap: false,
  wordWrap: 'off',
  smoothCaret: true,
}

const defaultKeybindings: KeybindingMap = {
  newFile: 'Ctrl+N',
  openFile: 'Ctrl+O',
  openFolder: 'Ctrl+Shift+E',
  save: 'Ctrl+S',
  run: 'Ctrl+Enter',
  debug: 'F5',
  toggleExplorer: 'Ctrl+B',
  quickOpen: 'Ctrl+P',
}

const webBridge: Bridge = {
  openFileDialog: async () => null,
  openFolderDialog: async () => null,
  readDir: async () => [],
  readFile: async () => '',
  saveFile: async (payload) => {
    const blob = new Blob([payload.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = payload.filePath?.split('/').pop() ?? 'algorithm.lea'
    link.click()
    URL.revokeObjectURL(url)
    return link.download
  },
  saveFileAs: async (payload) => {
    const blob = new Blob([payload.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = payload.suggestedName || 'algorithm.lea'
    link.click()
    URL.revokeObjectURL(url)
    return link.download
  },
  createEntry: async () => '',
  renameEntry: async () => '',
  deleteEntry: async () => false,
  getSettings: async () => {
    try {
      const raw = localStorage.getItem('leaforge.settings')
      if (!raw) return defaultSettings
      return { ...defaultSettings, ...(JSON.parse(raw) as Partial<Settings>) }
    } catch {
      return defaultSettings
    }
  },
  setSettings: async (payload) => {
    localStorage.setItem('leaforge.settings', JSON.stringify(payload))
  },
  getKeybindings: async () => {
    try {
      const raw = localStorage.getItem('leaforge.keybindings')
      if (!raw) return defaultKeybindings
      return { ...defaultKeybindings, ...(JSON.parse(raw) as Partial<KeybindingMap>) }
    } catch {
      return defaultKeybindings
    }
  },
  setKeybindings: async (payload) => {
    localStorage.setItem('leaforge.keybindings', JSON.stringify(payload))
    return payload
  },
  getRecentWorkspaces: async () => [],
  openRecentWorkspace: async () => false,
  newWorkspaceWindow: async () => false,
  onMenuAction: () => () => undefined,
  onWorkspaceOpenPath: () => () => undefined,
}

export function getBridge(): Bridge {
  const nativeBridge = window.leaForge as Bridge | undefined
  return nativeBridge ?? webBridge
}
