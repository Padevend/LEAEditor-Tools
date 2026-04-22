Redesign complet en conservant la meme logique, les memes imports et exports (reecris la logique des composants exactement comme c'est sans ajouer d'autre options redesign juste les champ existant et organise les mieux modifie juste le design pour voir plus vscode-like avec le theme Tokyo-night dark
la palette de coueleur a utiliser est
## Color Palette
#### Tokyo Night and Tokyo Night Storm
| Color&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Use |
| ---------- | ------------------------------------------------------------ |
| ![#f7768e](https://place-hold.it/15/f7768e/f7768e?text=+) `#f7768e` | This keyword, HTML elements, Regex group symbol, CSS units, Terminal Red |
| ![#ff9e64](https://place-hold.it/15/ff9e64/ff9e64?text=+) `#ff9e64` | Number and Boolean constants, Language support constants |
| ![#e0af68](https://place-hold.it/15/e0af68/e0af68?text=+) `#e0af68` | Function parameters, Regex character sets, Terminal Yellow |
| ![#cfc9c2](https://place-hold.it/15/cfc9c2/cfc9c2?text=+) `#cfc9c2` | Parameters inside functions (semantic highlighting only) |
| ![#9ece6a](https://place-hold.it/15/9ece6a/9ece6a?text=+) `#9ece6a` | Strings, CSS class names |
| ![#73daca](https://place-hold.it/15/73daca/73daca?text=+) `#73daca` | Object literal keys, Markdown links, Terminal Green |
| ![#b4f9f8](https://place-hold.it/15/b4f9f8/b4f9f8?text=+) `#b4f9f8` | Regex literal strings |
| ![#2ac3de](https://place-hold.it/15/2ac3de/2ac3de?text=+) `#2ac3de` | Language support functions, CSS HTML elements |
| ![#7dcfff](https://place-hold.it/15/7dcfff/7dcfff?text=+) `#7dcfff` | Object properties, Regex quantifiers and flags, Markdown headings, Terminal Cyan, Markdown code, Import/export keywords |
| ![#7aa2f7](https://place-hold.it/15/7aa2f7/7aa2f7?text=+) `#7aa2f7` | Function names, CSS property names, Terminal Blue |
| ![#bb9af7](https://place-hold.it/15/bb9af7/bb9af7?text=+) `#bb9af7` | Control Keywords, Storage Types, Regex symbols and operators, HTML Attributes, Terminal Magenta |
| ![#c0caf5](https://place-hold.it/15/c0caf5/c0caf5?text=+) `#c0caf5` | Variables, Class names, Terminal White |
| ![#a9b1d6](https://place-hold.it/15/a9b1d6/a9b1d6?text=+) `#a9b1d6` | Editor Foreground |
| ![#9aa5ce](https://place-hold.it/15/9aa5ce/9aa5ce?text=+) `#9aa5ce` | Markdown Text, HTML Text |
| ![#565f89](https://place-hold.it/15/565f89/565f89?text=+) `#565f89` | Comments |
| ![#414868](https://place-hold.it/15/414868/414868?text=+) `#414868` | Terminal Black |
| ![#24283b](https://place-hold.it/15/24283b/24283b?text=+) `#24283b` | Editor Background (Storm) |
| ![#1a1b26](https://place-hold.it/15/1a1b26/1a1b26?text=+) `#1a1b26` | Editor Background (Night) |

## composants
```tsx
import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import {
  Blocks,
  Bug,
  FileCode2,
  FolderOpen,
  Play,
  Search,
  Settings,
  Terminal,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { useWorkspaceStore } from '@entities/workspace/model/workspaceStore'
import { LeaEditor } from '@features/editor/ui/LeaEditor'
import { ExplorerTree } from '@features/files/ui/ExplorerTree'
import { ConsolePanel } from '@features/run/ui/ConsolePanel'
import { getBridge } from '@shared/lib/platform/bridge'
import type { ActivityTab, KeybindingMap } from '@shared/types/ide'

function parseShortcut(shortcut: string) {
  const parts = shortcut.toLowerCase().split('+').map((item) => item.trim())
  return {
    ctrl: parts.includes('ctrl') || parts.includes('cmd'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
    key: parts.find((item) => !['ctrl', 'cmd', 'shift', 'alt'].includes(item)) ?? '',
  }
}

function matchesShortcut(shortcut: string, event: KeyboardEvent) {
  const parsed = parseShortcut(shortcut)
  const eventKey = event.key.toLowerCase()
  return (
    parsed.ctrl === event.ctrlKey &&
    parsed.shift === event.shiftKey &&
    parsed.alt === event.altKey &&
    parsed.key === eventKey
  )
}

export function IdeShell() {
  const docs = useWorkspaceStore((s) => s.docs)
  const activeDocId = useWorkspaceStore((s) => s.activeDocId)
  const explorerRootPath = useWorkspaceStore((s) => s.explorerRootPath)
  const explorerTree = useWorkspaceStore((s) => s.explorerTree)
  const activityTab = useWorkspaceStore((s) => s.activityTab)
  const showSecondarySidebar = useWorkspaceStore((s) => s.showSecondarySidebar)
  const searchTerm = useWorkspaceStore((s) => s.searchTerm)
  const breakpoints = useWorkspaceStore((s) => s.breakpoints)
  const consoleLines = useWorkspaceStore((s) => s.consoleLines)
  const runtime = useWorkspaceStore((s) => s.runtime)
  const settings = useWorkspaceStore((s) => s.settings)
  const keybindings = useWorkspaceStore((s) => s.keybindings)
  const showSettings = useWorkspaceStore((s) => s.showSettings)
  const recentWorkspaces = useWorkspaceStore((s) => s.recentWorkspaces)
  const runtimeInputDraft = useWorkspaceStore((s) => s.runtimeInputDraft)

  const init = useWorkspaceStore((s) => s.init)
  const newFile = useWorkspaceStore((s) => s.newFile)
  const openFileDialog = useWorkspaceStore((s) => s.openFileDialog)
  const openFolderDialog = useWorkspaceStore((s) => s.openFolderDialog)
  const openWorkspacePath = useWorkspaceStore((s) => s.openWorkspacePath)
  const saveCurrent = useWorkspaceStore((s) => s.saveCurrent)
  const saveCurrentAs = useWorkspaceStore((s) => s.saveCurrentAs)
  const setActiveDoc = useWorkspaceStore((s) => s.setActiveDoc)
  const updateDoc = useWorkspaceStore((s) => s.updateDoc)
  const closeDoc = useWorkspaceStore((s) => s.closeDoc)
  const setActivityTab = useWorkspaceStore((s) => s.setActivityTab)
  const setSearchTerm = useWorkspaceStore((s) => s.setSearchTerm)
  const toggleBreakpoint = useWorkspaceStore((s) => s.toggleBreakpoint)
  const runCurrent = useWorkspaceStore((s) => s.runCurrent)
  const debugCurrent = useWorkspaceStore((s) => s.debugCurrent)
  const stopRun = useWorkspaceStore((s) => s.stopRun)
  const applySettings = useWorkspaceStore((s) => s.applySettings)
  const applyKeybindings = useWorkspaceStore((s) => s.applyKeybindings)
  const setSettingsVisible = useWorkspaceStore((s) => s.setSettingsVisible)
  const openRecentWorkspace = useWorkspaceStore((s) => s.openRecentWorkspace)
  const openNewWorkspaceWindow = useWorkspaceStore((s) => s.openNewWorkspaceWindow)
  const setRuntimeInputDraft = useWorkspaceStore((s) => s.setRuntimeInputDraft)
  const submitRuntimeInput = useWorkspaceStore((s) => s.submitRuntimeInput)

  const [draftKeybindings, setDraftKeybindings] = useState<KeybindingMap>(keybindings)

  const activeDoc = useMemo(() => docs.find((doc) => doc.id === activeDocId) ?? docs[0], [docs, activeDocId])

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    setDraftKeybindings(keybindings)
  }, [keybindings])

  useEffect(() => {
    const bridge = getBridge()
    const disposeMenu = bridge.onMenuAction((action) => {
      if (action === 'file:new') newFile()
      if (action === 'file:open') void openFileDialog()
      if (action === 'folder:open') void openFolderDialog()
      if (action === 'file:save') void saveCurrent()
      if (action === 'file:saveAs') void saveCurrentAs()
      if (action === 'run:start') void runCurrent()
      if (action === 'debug:start') void debugCurrent()
      if (action === 'run:stop') stopRun()
      if (action === 'settings:open') setSettingsVisible(true)
      if (action === 'workspace:new-window') void openNewWorkspaceWindow()
      if (action === 'edit:find' || action === 'edit:replace') setActivityTab('search')
    })

    const disposeWorkspace = bridge.onWorkspaceOpenPath((workspacePath) => {
      void openWorkspacePath(workspacePath)
    })

    return () => {
      disposeMenu()
      disposeWorkspace()
    }
  }, [newFile, openFileDialog, openFolderDialog, saveCurrent, saveCurrentAs, runCurrent, debugCurrent, stopRun, setSettingsVisible, setActivityTab, openNewWorkspaceWindow, openWorkspacePath])

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (matchesShortcut(keybindings.newFile, event)) {
        event.preventDefault()
        newFile()
      }
      if (matchesShortcut(keybindings.openFile, event)) {
        event.preventDefault()
        void openFileDialog()
      }
      if (matchesShortcut(keybindings.openFolder, event)) {
        event.preventDefault()
        void openFolderDialog()
      }
      if (matchesShortcut(keybindings.save, event)) {
        event.preventDefault()
        void saveCurrent()
      }
      if (matchesShortcut(keybindings.run, event)) {
        event.preventDefault()
        void runCurrent()
      }
      if (matchesShortcut(keybindings.debug, event)) {
        event.preventDefault()
        void debugCurrent()
      }
      if (matchesShortcut(keybindings.toggleExplorer, event)) {
        event.preventDefault()
        setActivityTab('explorer')
      }
      if (matchesShortcut(keybindings.quickOpen, event)) {
        event.preventDefault()
        setActivityTab('search')
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [keybindings, newFile, openFileDialog, openFolderDialog, saveCurrent, runCurrent, debugCurrent, setActivityTab])

  const runEnabled = Boolean(activeDoc?.isLea)

  const outline = (activeDoc?.content ?? '')
    .split('\n')
    .map((line, index) => ({ line, n: index + 1 }))
    .filter((item) => /^(Algorithme|Variable|Type|Enregistrement|Début|Fin|Si|TantQue|Pour|Fonction|Procedure)/.test(item.line.trim()))

  const searchResults = (activeDoc?.content ?? '')
    .split('\n')
    .map((line, index) => ({ line, n: index + 1 }))
    .filter((item) => item.line.toLowerCase().includes(searchTerm.toLowerCase()) && searchTerm.trim().length > 0)

  const activityButtons: Array<{ key: ActivityTab; title: string; icon: LucideIcon }> = [
    { key: 'explorer', title: 'Explorer', icon: FileCode2 },
    { key: 'search', title: 'Search', icon: Search },
    { key: 'run', title: 'Run & Debug', icon: Bug },
    { key: 'extensions', title: 'Extensions', icon: Blocks },
  ]

  return (
    <div className="grid h-full grid-rows-[34px_1fr_220px] bg-tn-bg text-tn-fg">
      <div className="flex items-center justify-between border-b border-tn-border bg-[#171a2d] px-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-semibold tracking-wide text-tn-accent">LEAForge</span>
          <button className="text-tn-muted hover:text-tn-fg" onClick={newFile}>File</button>
          <button className="text-tn-muted hover:text-tn-fg" onClick={() => setActivityTab('search')}>Edit</button>
          <button className="text-tn-muted hover:text-tn-fg" onClick={() => void runCurrent()}>Run</button>
          <button className="text-tn-muted hover:text-tn-fg" onClick={() => setSettingsVisible(true)}>Settings</button>
        </div>
        <div className="flex items-center gap-2 text-tn-muted">
          <Workflow size={14} />
          <span>{explorerRootPath ? explorerRootPath.split('/').pop() : 'No Workspace'}</span>
        </div>
      </div>

      <div className="grid grid-cols-[48px_auto_1fr] overflow-hidden">
        <div className="flex flex-col items-center justify-between border-r border-tn-border bg-[#16182a] py-2">
          <div className="flex flex-col items-center gap-2">
            {activityButtons.map(({ key, title, icon: Icon }) => (
              <button
                key={key}
                title={title}
                onClick={() => setActivityTab(key)}
                className={clsx(
                  'rounded p-2 transition-colors',
                  activityTab === key ? 'bg-tn-panel2 text-tn-accent' : 'text-tn-muted hover:bg-tn-panel2 hover:text-tn-fg',
                )}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>

          <button
            title="Settings"
            onClick={() => setSettingsVisible(true)}
            className="rounded p-2 text-tn-muted hover:bg-tn-panel2 hover:text-tn-fg"
          >
            <Settings size={18} />
          </button>
        </div>

        {showSecondarySidebar && (
          <div className="w-[300px] border-r border-tn-border bg-tn-panel">
            <div className="border-b border-tn-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-tn-muted">
              {activityTab}
            </div>

            {activityTab === 'explorer' && (
              <div className="h-full overflow-auto">
                <div className="border-b border-tn-border p-2">
                  <div className="mb-2 flex items-center gap-1">
                    <button className="rounded bg-tn-panel2 px-2 py-1 text-xs" onClick={() => void openFolderDialog()}>
                      <FolderOpen size={12} className="mr-1 inline" /> Open
                    </button>
                    <button className="rounded bg-tn-panel2 px-2 py-1 text-xs" onClick={() => void openNewWorkspaceWindow()}>
                      + Window
                    </button>
                  </div>
                  <div className="text-[11px] text-tn-muted">Récents</div>
                  <div className="mt-1 space-y-1">
                    {recentWorkspaces.slice(0, 5).map((item) => (
                      <button
                        key={item.path}
                        className="block w-full truncate rounded bg-tn-panel2 px-2 py-1 text-left text-[11px] hover:bg-tn-border"
                        onClick={() => void openRecentWorkspace(item.path)}
                        title={item.path}
                      >
                        {item.path}
                      </button>
                    ))}
                  </div>
                </div>
                <ExplorerTree rootPath={explorerRootPath} entries={explorerTree} />
              </div>
            )}

            {activityTab === 'search' && (
              <div className="p-2 text-xs">
                <input
                  className="mb-2 w-full rounded border border-tn-border bg-tn-panel2 px-2 py-1 outline-none"
                  placeholder="Rechercher dans le fichier..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
                <div className="max-h-[260px] space-y-1 overflow-auto">
                  {searchResults.map((result) => (
                    <div key={`s-${result.n}`} className="rounded bg-tn-panel2 px-2 py-1 text-[11px]">
                      L{result.n}: {result.line}
                    </div>
                  ))}
                </div>

                <div className="mt-4 text-[11px] text-tn-muted">Outline</div>
                <div className="mt-1 max-h-[260px] space-y-1 overflow-auto">
                  {outline.map((item) => (
                    <div key={`o-${item.n}`} className="rounded bg-tn-panel2 px-2 py-1 text-[11px]">
                      L{item.n}: {item.line.trim()}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activityTab === 'run' && (
              <div className="p-2 text-xs">
                <div className="mb-2 grid grid-cols-3 gap-1">
                  <button className="rounded bg-tn-accent px-2 py-1 text-black disabled:opacity-40" disabled={!runEnabled} onClick={() => void runCurrent()}>
                    <Play size={12} className="mr-1 inline" /> Run
                  </button>
                  <button className="rounded bg-tn-accent2 px-2 py-1 text-black disabled:opacity-40" disabled={!runEnabled} onClick={() => void debugCurrent()}>
                    <Bug size={12} className="mr-1 inline" /> Debug
                  </button>
                  <button className="rounded bg-tn-panel2 px-2 py-1" onClick={stopRun}>Stop</button>
                </div>

                <div className="rounded border border-tn-border bg-tn-panel2 p-2">
                  <div className="mb-1 text-[11px] text-tn-muted">Breakpoints</div>
                  {breakpoints.length === 0 ? (
                    <div className="text-[11px] text-tn-muted">Aucun breakpoint</div>
                  ) : (
                    <div className="space-y-1">
                      {breakpoints.sort((a, b) => a - b).map((line) => (
                        <button key={line} className="block w-full rounded bg-tn-panel px-2 py-1 text-left text-[11px]" onClick={() => toggleBreakpoint(line)}>
                          Ligne {line}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activityTab === 'extensions' && (
              <div className="p-3 text-xs text-tn-muted">
                Système de plugins prêt pour extension LEAForge (MVP: structure UI).
              </div>
            )}
          </div>
        )}

        <div className="grid grid-rows-[36px_1fr] overflow-hidden">
          <div className="flex items-center justify-between border-b border-tn-border bg-tn-panel2 px-2">
            <div className="flex h-full items-center gap-1 overflow-x-auto">
              {docs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => setActiveDoc(doc.id)}
                  className={clsx(
                    'group flex h-8 items-center gap-2 rounded-t border px-3 text-xs',
                    doc.id === activeDoc?.id
                      ? 'border-tn-border bg-tn-panel text-tn-fg'
                      : 'border-transparent bg-transparent text-tn-muted hover:bg-tn-panel',
                  )}
                >
                  <span>{doc.name}{doc.dirty ? ' •' : ''}</span>
                  <span
                    className="text-tn-muted group-hover:text-tn-danger"
                    onClick={(event) => {
                      event.stopPropagation()
                      closeDoc(doc.id)
                    }}
                  >
                    ✕
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 text-xs">
              <button className="rounded bg-tn-panel px-2 py-1" onClick={() => void openFileDialog()}>Open</button>
              <button className="rounded bg-tn-panel px-2 py-1" onClick={() => void saveCurrent()}>Save</button>
              <button className="rounded bg-tn-panel px-2 py-1" onClick={() => void saveCurrentAs()}>Save As</button>
            </div>
          </div>

          <div className="relative">
            {activeDoc ? (
              <LeaEditor
                value={activeDoc.content}
                onChange={(value) => void updateDoc(activeDoc.id, value)}
                breakpoints={breakpoints}
                onToggleBreakpoint={toggleBreakpoint}
                pointerLine={runtime.pointerLine}
                fontSize={settings.fontSize}
                fontFamily={settings.fontFamily}
                tabSize={settings.tabSize}
                lineHeight={settings.lineHeight}
                minimap={settings.minimap}
                wordWrap={settings.wordWrap}
                smoothCaret={settings.smoothCaret}
              />
            ) : null}
          </div>
        </div>
      </div>

      <div className="border-t border-tn-border bg-tn-panel2">
        <ConsolePanel
          lines={consoleLines}
          runtime={runtime}
          inputDraft={runtimeInputDraft}
          onInputDraftChange={setRuntimeInputDraft}
          onSubmitInput={submitRuntimeInput}
        />
      </div>

      {showSettings && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-[860px] rounded-xl border border-tn-border bg-[#141728] p-4 shadow-soft">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-tn-accent">Settings & Keybindings</h2>
              <button className="rounded bg-tn-panel2 px-2 py-1 text-xs" onClick={() => setSettingsVisible(false)}>Close</button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 rounded border border-tn-border bg-tn-panel p-3">
                <div className="font-semibold">Editor</div>
                <label className="flex flex-col gap-1">
                  <span>Font family</span>
                  <input className="rounded border border-tn-border bg-tn-panel2 px-2 py-1" value={settings.fontFamily} onChange={(event) => void applySettings({ ...settings, fontFamily: event.target.value })} />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Font size</span>
                  <input type="number" className="rounded border border-tn-border bg-tn-panel2 px-2 py-1" value={settings.fontSize} onChange={(event) => void applySettings({ ...settings, fontSize: Number(event.target.value) || 14 })} />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Tab size</span>
                  <input type="number" className="rounded border border-tn-border bg-tn-panel2 px-2 py-1" value={settings.tabSize} onChange={(event) => void applySettings({ ...settings, tabSize: Number(event.target.value) || 2 })} />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Line height</span>
                  <input type="number" step="0.1" className="rounded border border-tn-border bg-tn-panel2 px-2 py-1" value={settings.lineHeight} onChange={(event) => void applySettings({ ...settings, lineHeight: Number(event.target.value) || 1.6 })} />
                </label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={settings.minimap} onChange={(event) => void applySettings({ ...settings, minimap: event.target.checked })} /> Minimap</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={settings.autoSave} onChange={(event) => void applySettings({ ...settings, autoSave: event.target.checked })} /> Auto-save</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={settings.smoothCaret} onChange={(event) => void applySettings({ ...settings, smoothCaret: event.target.checked })} /> Smooth caret</label>
                <label className="flex items-center gap-2">
                  Word wrap
                  <select className="rounded border border-tn-border bg-tn-panel2 px-2 py-1" value={settings.wordWrap} onChange={(event) => void applySettings({ ...settings, wordWrap: event.target.value as 'off' | 'on' })}>
                    <option value="off">off</option>
                    <option value="on">on</option>
                  </select>
                </label>
              </div>

              <div className="space-y-2 rounded border border-tn-border bg-tn-panel p-3">
                <div className="font-semibold">Custom keybindings</div>
                {(Object.keys(draftKeybindings) as Array<keyof KeybindingMap>).map((key) => (
                  <label key={key} className="flex items-center gap-2">
                    <span className="w-40 capitalize text-tn-muted">{key}</span>
                    <input
                      className="flex-1 rounded border border-tn-border bg-tn-panel2 px-2 py-1"
                      value={draftKeybindings[key]}
                      onChange={(event) => setDraftKeybindings((prev) => ({ ...prev, [key]: event.target.value }))}
                    />
                  </label>
                ))}
                <button className="mt-2 rounded bg-tn-accent px-2 py-1 text-black" onClick={() => void applyKeybindings(draftKeybindings)}>
                  Appliquer les raccourcis
                </button>
                <pre className="max-h-[180px] overflow-auto rounded bg-tn-panel2 p-2 text-[11px]">{JSON.stringify({ settings, keybindings: draftKeybindings }, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-1 right-2 flex items-center gap-2 text-[10px] text-tn-muted">
        <Terminal size={12} />
        <span>LEAForge • VSCode-like mode</span>
      </div>
    </div>
  )
}
```