import { app, BrowserWindow, dialog, ipcMain, Menu } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs/promises'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

app.commandLine.appendSwitch('disable-gpu')
app.commandLine.appendSwitch('disable-software-rasterizer')

let win: BrowserWindow | null
const windows = new Set<BrowserWindow>()

type KeybindingPayload = Record<string, string>
type RecentWorkspace = { path: string; openedAt: number }

type SettingsPayload = {
  theme: 'tokyo-night'
  fontFamily: string
  fontSize: number
  autoSave: boolean
  tabSize: number
  lineHeight: number
  minimap: boolean
  wordWrap: 'off' | 'on'
  smoothCaret: boolean
}

const defaultSettings: SettingsPayload = {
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

const defaultKeybindings: KeybindingPayload = {
  newFile: 'Ctrl+N',
  openFile: 'Ctrl+O',
  openFolder: 'Ctrl+Shift+E',
  save: 'Ctrl+S',
  run: 'Ctrl+Enter',
  debug: 'F5',
  toggleExplorer: 'Ctrl+B',
  quickOpen: 'Ctrl+P',
}

function getUserDataPath(fileName: string) {
  return path.join(app.getPath('userData'), fileName)
}

async function readSettings(): Promise<SettingsPayload> {
  try {
    const raw = await fs.readFile(getUserDataPath('settings.json'), 'utf8')
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<SettingsPayload>) }
  } catch {
    return defaultSettings
  }
}

async function readKeybindings(): Promise<KeybindingPayload> {
  try {
    const raw = await fs.readFile(getUserDataPath('keybindings.json'), 'utf8')
    return { ...defaultKeybindings, ...(JSON.parse(raw) as KeybindingPayload) }
  } catch {
    return defaultKeybindings
  }
}

async function writeKeybindings(next: KeybindingPayload): Promise<void> {
  await fs.writeFile(getUserDataPath('keybindings.json'), JSON.stringify(next, null, 2), 'utf8')
}

async function readRecentWorkspaces(): Promise<RecentWorkspace[]> {
  try {
    const raw = await fs.readFile(getUserDataPath('recent-workspaces.json'), 'utf8')
    const parsed = JSON.parse(raw) as RecentWorkspace[]
    return parsed.slice(0, 20)
  } catch {
    return []
  }
}

async function addRecentWorkspace(workspacePath: string): Promise<void> {
  if (!workspacePath) return
  const recents = await readRecentWorkspaces()
  const next = [{ path: workspacePath, openedAt: Date.now() }, ...recents.filter((item) => item.path !== workspacePath)].slice(0, 20)
  await fs.writeFile(getUserDataPath('recent-workspaces.json'), JSON.stringify(next, null, 2), 'utf8')
}

async function writeSettings(next: SettingsPayload): Promise<void> {
  await fs.writeFile(getUserDataPath('settings.json'), JSON.stringify(next, null, 2), 'utf8')
}

function sendMenuAction(action: string) {
  BrowserWindow.getFocusedWindow()?.webContents.send('menu-action', action)
}

function createAppMenu() {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'New file', accelerator: 'CmdOrCtrl+N', click: () => sendMenuAction('file:new') },
        { label: 'Open file', accelerator: 'CmdOrCtrl+O', click: () => sendMenuAction('file:open') },
        { label: 'Open folder', click: () => sendMenuAction('folder:open') },
        { label: 'New workspace window', accelerator: 'CmdOrCtrl+Shift+N', click: () => sendMenuAction('workspace:new-window') },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => sendMenuAction('file:save') },
        { label: 'Save as', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendMenuAction('file:saveAs') },
        { type: 'separator' },
        { label: 'Settings', click: () => sendMenuAction('settings:open') },
      ],
    },
    {
      label: 'Run',
      submenu: [
        { label: 'Run', accelerator: 'Ctrl+Enter', click: () => sendMenuAction('run:start') },
        { label: 'Debug', accelerator: 'F5', click: () => sendMenuAction('debug:start') },
        { label: 'Stop', click: () => sendMenuAction('run:stop') },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', role: 'undo' },
        { label: 'Redo', role: 'redo' },
        { type: 'separator' },
        { label: 'Copy', role: 'copy' },
        { label: 'Paste', role: 'paste' },
        { type: 'separator' },
        { label: 'Find', accelerator: 'CmdOrCtrl+F', click: () => sendMenuAction('edit:find') },
        { label: 'Replace', accelerator: 'CmdOrCtrl+H', click: () => sendMenuAction('edit:replace') },
      ],
    },
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

function createWindow() {
  const windowRef = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    width: 1420,
    height: 900,
    minWidth: 980,
    minHeight: 660,
    title: 'LEAForge',
    titleBarStyle: 'hiddenInset',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })
  win = windowRef
  windows.add(windowRef)

  windowRef.on('closed', () => {
    windows.delete(windowRef)
    if (win === windowRef) {
      win = BrowserWindow.getAllWindows()[0] ?? null
    }
  })

  // Test active push message to Renderer-process.
  windowRef.webContents.on('did-finish-load', () => {
    windowRef.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    windowRef.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    windowRef.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

ipcMain.handle('fs:openFileDialog', async () => {
  if (!win) return null
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'LEA', extensions: ['lea', 'txt'] }, { name: 'All', extensions: ['*'] }],
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  const content = await fs.readFile(filePath, 'utf8')
  return { filePath, content }
})

ipcMain.handle('fs:openFolderDialog', async () => {
  if (!win) return null
  const result = await dialog.showOpenDialog(win, { properties: ['openDirectory'] })
  if (result.canceled || result.filePaths.length === 0) return null
  const selectedPath = result.filePaths[0]
  await addRecentWorkspace(selectedPath)
  return selectedPath
})

ipcMain.handle('fs:readDir', async (_event, dirPath: string) => {
  const entries = await fs.readdir(dirPath, { withFileTypes: true })
  return await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(dirPath, entry.name)
      return {
        name: entry.name,
        path: fullPath,
        type: entry.isDirectory() ? 'directory' : 'file',
      }
    }),
  )
})

ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  return fs.readFile(filePath, 'utf8')
})

ipcMain.handle('fs:saveFile', async (_event, payload: { filePath?: string; content: string }) => {
  let target = payload.filePath
  if (!target) {
    if (!win) return null
    const saveResult = await dialog.showSaveDialog(win, {
      defaultPath: 'algorithm.lea',
      filters: [{ name: 'LEA', extensions: ['lea'] }, { name: 'Text', extensions: ['txt'] }],
    })
    if (saveResult.canceled || !saveResult.filePath) return null
    target = saveResult.filePath
  }
  await fs.writeFile(target, payload.content, 'utf8')
  return target
})

ipcMain.handle('fs:saveFileAs', async (_event, payload: { suggestedName: string; content: string }) => {
  if (!win) return null
  const saveResult = await dialog.showSaveDialog(win, {
    defaultPath: payload.suggestedName,
    filters: [{ name: 'LEA', extensions: ['lea'] }, { name: 'Text', extensions: ['txt'] }],
  })
  if (saveResult.canceled || !saveResult.filePath) return null
  await fs.writeFile(saveResult.filePath, payload.content, 'utf8')
  return saveResult.filePath
})

ipcMain.handle('fs:createEntry', async (_event, payload: { parentPath: string; name: string; kind: 'file' | 'folder' }) => {
  const targetPath = path.join(payload.parentPath, payload.name)
  if (payload.kind === 'folder') {
    await fs.mkdir(targetPath, { recursive: true })
  } else {
    await fs.writeFile(targetPath, '', 'utf8')
  }
  return targetPath
})

ipcMain.handle('fs:renameEntry', async (_event, payload: { targetPath: string; nextName: string }) => {
  const nextPath = path.join(path.dirname(payload.targetPath), payload.nextName)
  await fs.rename(payload.targetPath, nextPath)
  return nextPath
})

ipcMain.handle('fs:deleteEntry', async (_event, targetPath: string) => {
  await fs.rm(targetPath, { recursive: true, force: true })
  return true
})

ipcMain.handle('settings:get', async () => readSettings())
ipcMain.handle('settings:set', async (_event, payload: SettingsPayload) => {
  await writeSettings(payload)
  return payload
})

ipcMain.handle('keybindings:get', async () => readKeybindings())
ipcMain.handle('keybindings:set', async (_event, payload: KeybindingPayload) => {
  await writeKeybindings(payload)
  return payload
})

ipcMain.handle('workspace:getRecents', async () => readRecentWorkspaces())
ipcMain.handle('workspace:openRecent', async (_event, workspacePath: string) => {
  if (!workspacePath) return false
  createWindow()
  const target = BrowserWindow.getAllWindows().at(-1)
  if (!target) return false
  target.webContents.once('did-finish-load', () => {
    target.webContents.send('workspace:open-path', workspacePath)
  })
  await addRecentWorkspace(workspacePath)
  return true
})

ipcMain.handle('workspace:newWindow', async () => {
  createWindow()
  return true
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  createAppMenu()
  createWindow()
})
