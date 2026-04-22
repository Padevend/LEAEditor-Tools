import { create } from 'zustand'
import type {
  ActivityTab,
  ConsoleLine,
  Doc,
  FsEntry,
  KeybindingMap,
  RecentWorkspace,
  RuntimeState,
  Settings,
} from '@shared/types/ide'
import { debugLea, runLea } from '@shared/lib/lea/interpreter'
import { getBridge } from '@shared/lib/platform/bridge'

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

const defaultDocContent = `Algorithme Nom\n\nVariable\n  x : Entier\n\nDébut\n  Ecrire(\"Bonjour LEAForge\")\nFin\n`

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

async function buildTreeRecursive(dirPath: string): Promise<FsEntry[]> {
  const bridge = getBridge()
  const entries = await bridge.readDir(dirPath)
  const sorted = [...entries].sort((a, b) =>
    a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'directory' ? -1 : 1,
  )

  return Promise.all(
    sorted.map(async (entry) => {
      if (entry.type === 'directory') {
        const children = await buildTreeRecursive(entry.path)
        return { ...entry, expanded: true, children }
      }
      return entry
    }),
  )
}

type WorkspaceState = {
  docs: Doc[]
  activeDocId: string | null
  explorerRootPath: string | null
  explorerTree: FsEntry[]
  explorerExpandedDirs: Set<string>
  activityTab: ActivityTab
  showSecondarySidebar: boolean
  history: string[]
  breakpoints: number[]
  consoleLines: ConsoleLine[]
  runtime: RuntimeState
  settings: Settings
  keybindings: KeybindingMap
  showSettings: boolean
  searchTerm: string
  recentWorkspaces: RecentWorkspace[]
  runtimeInputDraft: string
  pendingInputResolve: ((val: string) => void) | null
  abortController: AbortController | null

  init: () => Promise<void>
  newFile: () => void
  openFileDialog: () => Promise<void>
  openFolderDialog: () => Promise<void>
  openWorkspacePath: (workspacePath: string) => Promise<void>
  openFilePath: (path: string) => Promise<void>
  saveCurrent: () => Promise<void>
  saveCurrentAs: () => Promise<void>
  setActiveDoc: (id: string) => void
  updateDoc: (id: string, content: string) => Promise<void>
  closeDoc: (id: string) => void
  refreshExplorer: () => Promise<void>
  createEntry: (parentPath: string, kind: 'file' | 'folder') => Promise<void>
  renameEntry: (targetPath: string) => Promise<void>
  deleteEntry: (targetPath: string) => Promise<void>
  toggleExpandDir: (path: string) => void
  setActivityTab: (tab: ActivityTab) => void
  toggleSecondarySidebar: () => void
  setSearchTerm: (term: string) => void
  toggleBreakpoint: (line: number) => void
  setConsoleLines: (lines: ConsoleLine[]) => void
  runCurrent: () => Promise<void>
  debugCurrent: () => Promise<void>
  stopRun: () => void
  abortRun: () => void
  setRuntimeInputDraft: (value: string) => void
  submitRuntimeInput: (val: string) => void
  applySettings: (next: Settings) => Promise<void>
  applyKeybindings: (next: KeybindingMap) => Promise<void>
  setSettingsVisible: (visible: boolean) => void
  openRecentWorkspace: (workspacePath: string) => Promise<void>
  openNewWorkspaceWindow: () => Promise<void>
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  docs: [{ id: uid(), name: 'main.lea', content: defaultDocContent, dirty: false, isLea: true }],
  activeDocId: null,
  explorerRootPath: null,
  explorerTree: [],
  explorerExpandedDirs: new Set(),
  activityTab: 'explorer',
  showSecondarySidebar: true,
  history: [],
  breakpoints: [],
      consoleLines: [{ type: 'system', text: 'LEAForge prêt.' }],
  runtime: { status: 'idle', pointerLine: null, inputVar: null },
  settings: defaultSettings,
  keybindings: defaultKeybindings,
  showSettings: false,
  searchTerm: '',
  recentWorkspaces: [],
  runtimeInputDraft: '',
  pendingInputResolve: null,
  abortController: null,

  init: async () => {
    const bridge = getBridge()
    const [settings, keybindings, recentWorkspaces] = await Promise.all([
      bridge.getSettings(),
      bridge.getKeybindings(),
      bridge.getRecentWorkspaces(),
    ])
    set((state) => ({
      settings,
      keybindings,
      recentWorkspaces,
      activeDocId: state.activeDocId ?? state.docs[0]?.id ?? null,
    }))
  },

  newFile: () => {
    const doc: Doc = {
      id: uid(),
      name: `untitled-${get().docs.length + 1}.lea`,
      content: defaultDocContent,
      dirty: false,
      isLea: true,
    }
    set((state) => ({ docs: [...state.docs, doc], activeDocId: doc.id, history: [...state.history, `Nouveau fichier ${doc.name}`] }))
  },

  openFileDialog: async () => {
    const bridge = getBridge()
    const selected = await bridge.openFileDialog()
    if (!selected) return
    const existing = get().docs.find((doc) => doc.path === selected.filePath)
    if (existing) {
      set({ activeDocId: existing.id })
      return
    }
    const name = selected.filePath.split('/').pop() ?? 'file.lea'
    const doc: Doc = { id: uid(), name, path: selected.filePath, content: selected.content, dirty: false, isLea: name.endsWith('.lea') }
    set((state) => ({ docs: [...state.docs, doc], activeDocId: doc.id, history: [...state.history, `Ouverture ${selected.filePath}`] }))
  },

  openFolderDialog: async () => {
    const bridge = getBridge()
    const folder = await bridge.openFolderDialog()
    if (!folder) return
    await get().openWorkspacePath(folder)
    const recentWorkspaces = await bridge.getRecentWorkspaces()
    set({ recentWorkspaces })
  },

  openWorkspacePath: async (workspacePath) => {
    const tree = await buildTreeRecursive(workspacePath)
    set((state) => ({
      explorerRootPath: workspacePath,
      explorerTree: tree,
      activityTab: 'explorer',
      history: [...state.history, `Workspace ${workspacePath}`],
    }))
  },

  openFilePath: async (path) => {
    const bridge = getBridge()
    const content = await bridge.readFile(path)
    const existing = get().docs.find((doc) => doc.path === path)
    if (existing) {
      set({ activeDocId: existing.id })
      return
    }
    const name = path.split('/').pop() ?? 'file.lea'
    const doc: Doc = { id: uid(), name, path, content, dirty: false, isLea: name.endsWith('.lea') }
    set((state) => ({ docs: [...state.docs, doc], activeDocId: doc.id, history: [...state.history, `Ouverture ${path}`] }))
  },

  saveCurrent: async () => {
    const bridge = getBridge()
    const state = get()
    const active = state.docs.find((doc) => doc.id === state.activeDocId)
    if (!active) return
    const target = await bridge.saveFile({ filePath: active.path, content: active.content })
    if (!target) return
    set((prev) => ({
      docs: prev.docs.map((doc) => doc.id === active.id ? { ...doc, path: target, name: target.split('/').pop() ?? doc.name, dirty: false, isLea: target.endsWith('.lea') } : doc),
      history: [...prev.history, `Sauvegarde ${target}`],
    }))
  },

  saveCurrentAs: async () => {
    const bridge = getBridge()
    const state = get()
    const active = state.docs.find((doc) => doc.id === state.activeDocId)
    if (!active) return
    const target = await bridge.saveFileAs({ suggestedName: active.name, content: active.content })
    if (!target) return
    set((prev) => ({
      docs: prev.docs.map((doc) => doc.id === active.id ? { ...doc, path: target, name: target.split('/').pop() ?? doc.name, dirty: false, isLea: target.endsWith('.lea') } : doc),
      history: [...prev.history, `Sauvegarde sous ${target}`],
    }))
  },

  setActiveDoc: (id) => set({ activeDocId: id }),

  updateDoc: async (id, content) => {
    const bridge = getBridge()
    set((state) => ({ docs: state.docs.map((doc) => doc.id === id ? { ...doc, content, dirty: true } : doc) }))
    const state = get()
    const doc = state.docs.find((item) => item.id === id)
    if (doc && state.settings.autoSave) {
      const target = await bridge.saveFile({ filePath: doc.path, content })
      if (!target) return
      set((prev) => ({ docs: prev.docs.map((item) => item.id === id ? { ...item, path: target, dirty: false, name: target.split('/').pop() ?? item.name } : item) }))
    }
  },

  closeDoc: (id) => {
    const { docs, activeDocId } = get()
    const nextDocs = docs.filter((doc) => doc.id !== id)
    const fallback: Doc = { id: uid(), name: 'main.lea', content: defaultDocContent, dirty: false, isLea: true }
    const docsFinal = nextDocs.length ? nextDocs : [fallback]
    const nextActive = activeDocId === id ? docsFinal[0]?.id ?? null : activeDocId
    set({ docs: docsFinal, activeDocId: nextActive })
  },

  refreshExplorer: async () => {
    const root = get().explorerRootPath
    if (!root) return
    const tree = await buildTreeRecursive(root)
    set({ explorerTree: tree })
  },

  createEntry: async (parentPath, kind) => {
    const bridge = getBridge()
    const name = window.prompt(kind === 'file' ? 'Nom du fichier' : 'Nom du dossier')
    if (!name) return
    await bridge.createEntry({ parentPath, name, kind })
    await get().refreshExplorer()
  },

  renameEntry: async (targetPath) => {
    const bridge = getBridge()
    const nextName = window.prompt('Nouveau nom')
    if (!nextName) return
    await bridge.renameEntry({ targetPath, nextName })
    await get().refreshExplorer()
  },

  deleteEntry: async (targetPath) => {
    const bridge = getBridge()
    if (!window.confirm(`Supprimer ${targetPath} ?`)) return
    await bridge.deleteEntry(targetPath)
    await get().refreshExplorer()
  },

  toggleExpandDir: (path: string) => {
    set((state) => {
      const next = new Set(state.explorerExpandedDirs)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return { explorerExpandedDirs: next }
    })
  },

  setActivityTab: (tab) => set({ activityTab: tab }),
  toggleSecondarySidebar: () => set((state) => ({ showSecondarySidebar: !state.showSecondarySidebar })),
  setSearchTerm: (term) => set({ searchTerm: term }),

  toggleBreakpoint: (line) => {
    set((state) => ({
      breakpoints: state.breakpoints.includes(line)
        ? state.breakpoints.filter((item) => item !== line)
        : [...state.breakpoints, line],
    }))
  },

  runCurrent: async () => {
    const state = get()
    const active = state.docs.find((doc) => doc.id === state.activeDocId)
    if (!active || !active.isLea) return

    const ac = new AbortController()

    set(() => ({ 
      runtime: { status: 'running', pointerLine: null, inputVar: null }, 
      consoleLines: [{ type: 'system', text: `Run ${active.name}` }],
      abortController: ac
    }))

    const result = await runLea(active.content, {
      readInput: async (varName) => {
        set((prev) => ({ 
          runtime: { ...prev.runtime, status: 'waiting_input', inputVar: varName }, 
          consoleLines: [...prev.consoleLines, { type: 'system', text: `Entrée requise pour ${varName}` }] 
        }))
        return new Promise<string>((resolve) => {
          set({ pendingInputResolve: resolve })
        })
      },
      onStep: ({ line, variables, output }) => {
        set((prev) => ({ 
          runtime: { ...prev.runtime, pointerLine: line, variables }, 
          consoleLines: output.map((text) => ({ type: 'output', text })) 
        }))
      },
    })

    const lines: ConsoleLine[] = result.errors.length
      ? result.errors.map((text) => ({ type: 'error' as const, text }))
      : [...result.output.map((text) => ({ type: 'output' as const, text })), { type: 'system' as const, text: 'Exécution terminée.' }]

    set((prev) => ({
      runtime: { status: 'idle', pointerLine: result.pausedAt ?? null, inputVar: null },
      consoleLines: lines.length ? lines : prev.consoleLines,
      history: [...prev.history, `Run ${active.name}`],
      abortController: null,
      pendingInputResolve: null
    }))
  },

  debugCurrent: async () => {
    const state = get()
    const active = state.docs.find((doc) => doc.id === state.activeDocId)
    if (!active || !active.isLea) return

    const ac = new AbortController()
    set(() => ({ runtime: { status: 'debugging', pointerLine: null, inputVar: null }, abortController: ac }))

    const result = await debugLea(active.content, state.breakpoints, (line, _vars, output) => {
      set({ runtime: { status: 'debugging', pointerLine: line, inputVar: null }, consoleLines: output.map((text) => ({ type: 'output', text })) })
    }, async (varName) => {
      set((prev) => ({ runtime: { ...prev.runtime, status: 'waiting_input', inputVar: varName }, consoleLines: [...prev.consoleLines, { type: 'system', text: `Entrée requise pour ${varName}` }] }))
      return new Promise<string>((resolve) => {
        set({ pendingInputResolve: resolve })
      })
    })

    if (result.errors.length > 0) {
      set({ runtime: { status: 'idle', pointerLine: null, inputVar: null }, consoleLines: result.errors.map((text) => ({ type: 'error', text })), abortController: null, pendingInputResolve: null })
      return
    }

    set((prev) => ({
      runtime: { status: 'idle', pointerLine: result.pausedAt ?? prev.runtime.pointerLine, inputVar: null },
      consoleLines: result.output.length ? result.output.map((text) => ({ type: 'output', text })) : prev.consoleLines,
      history: [...prev.history, `Debug ${active.name}`],
      abortController: null,
      pendingInputResolve: null
    }))
  },

  stopRun: () => {
    get().abortRun()
    set((state) => ({ runtime: { status: 'idle', pointerLine: null, inputVar: null }, pendingInputResolve: null }))
  },

  abortRun: () => {
    const { abortController, pendingInputResolve } = get()
    if (abortController) {
      abortController.abort()
    }
    if (pendingInputResolve) {
      pendingInputResolve('')
    }
    set({ abortController: null, pendingInputResolve: null })
  },

  setRuntimeInputDraft: (value) => set({ runtimeInputDraft: value }),

  submitRuntimeInput: (val: string) => {
    const { pendingInputResolve, runtime } = get()
    if (!pendingInputResolve) return
    pendingInputResolve(val)
    set((state) => ({ 
      runtimeInputDraft: '', 
      runtime: { ...state.runtime, status: 'running', inputVar: null }, 
      consoleLines: [...state.consoleLines, { type: 'input', text: val, varName: runtime.inputVar ?? '' }],
      pendingInputResolve: null 
    }))
  },
  
  setConsoleLines: (lines) => set({ consoleLines: lines }),

  applySettings: async (next) => {
    const bridge = getBridge()
    await bridge.setSettings(next)
    set((state) => ({ settings: next, history: [...state.history, 'Mise à jour settings'] }))
  },

  applyKeybindings: async (next) => {
    const bridge = getBridge()
    const saved = await bridge.setKeybindings(next)
    set((state) => ({ keybindings: saved, history: [...state.history, 'Mise à jour raccourcis'] }))
  },

  setSettingsVisible: (visible) => set({ showSettings: visible }),

  openRecentWorkspace: async (workspacePath) => {
    const bridge = getBridge()
    const opened = await bridge.openRecentWorkspace(workspacePath)
    if (!opened) {
      await get().openWorkspacePath(workspacePath)
    }
  },

  openNewWorkspaceWindow: async () => {
    const bridge = getBridge()
    await bridge.newWorkspaceWindow()
  },
}))
