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
  Plus,
  FolderPlus,
  RefreshCw,
  X,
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
      if (matchesShortcut(keybindings.newFile, event)) { event.preventDefault(); newFile() }
      if (matchesShortcut(keybindings.openFile, event)) { event.preventDefault(); void openFileDialog() }
      if (matchesShortcut(keybindings.openFolder, event)) { event.preventDefault(); void openFolderDialog() }
      if (matchesShortcut(keybindings.save, event)) { event.preventDefault(); void saveCurrent() }
      if (matchesShortcut(keybindings.run, event)) { event.preventDefault(); void runCurrent() }
      if (matchesShortcut(keybindings.debug, event)) { event.preventDefault(); void debugCurrent() }
      if (matchesShortcut(keybindings.toggleExplorer, event)) { event.preventDefault(); setActivityTab('explorer') }
      if (matchesShortcut(keybindings.quickOpen, event)) { event.preventDefault(); setActivityTab('search') }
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
    <div className="flex flex-col h-screen w-screen bg-tn-bg text-tn-fg overflow-hidden font-sans">
      {/* Title Bar */}
      <div className="flex h-[35px] shrink-0 items-center justify-between border-b border-tn-border bg-tn-panel2 px-3 text-[13px]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-sm bg-tn-accent opacity-80" />
            <span className="font-semibold text-tn-fg">LEAForge</span>
          </div>
          <div className="flex items-center gap-1">
            <button className="rounded px-2 pt-[2px] pb-[3px] text-tn-fg hover:bg-tn-border" onClick={newFile}>File</button>
            <button className="rounded px-2 pt-[2px] pb-[3px] text-tn-fg hover:bg-tn-border" onClick={() => setActivityTab('search')}>Edit</button>
            <button className="rounded px-2 pt-[2px] pb-[3px] text-tn-fg hover:bg-tn-border" onClick={() => void runCurrent()}>Run</button>
          </div>
        </div>
        <div className="flex flex-1 justify-center max-w-[400px]">
          <div className="flex w-full cursor-text items-center justify-center gap-2 rounded-md border border-tn-border bg-tn-bg px-3 py-1 text-tn-muted transition-colors hover:border-tn-muted">
            <Search size={14} />
            <span className="text-xs">LEAForge Workspace</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Workflow size={14} className="text-tn-muted" />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Activity Bar */}
        <div className="flex w-[48px] shrink-0 flex-col items-center justify-between border-r border-tn-border bg-tn-panel2 py-2">
          <div className="flex w-full flex-col items-center gap-2">
            {activityButtons.map(({ key, title, icon: Icon }) => (
              <button
                key={key}
                title={title}
                onClick={() => setActivityTab(key)}
                className={clsx(
                  'relative flex w-full justify-center py-2 transition-colors',
                  activityTab === key ? 'text-tn-fg' : 'text-tn-muted hover:text-tn-fg',
                )}
              >
                {activityTab === key && <div className="absolute left-0 top-0 h-full w-[2px] bg-tn-accent" />}
                <Icon size={24} strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <button
            title="Settings"
            onClick={() => setSettingsVisible(true)}
            className="flex w-full justify-center py-2 text-tn-muted transition-colors hover:text-tn-fg"
          >
            <Settings size={24} strokeWidth={1.5} />
          </button>
        </div>

        {/* Sidebar */}
        {showSecondarySidebar && (
          <div className="flex w-[280px] shrink-0 flex-col border-r border-tn-border bg-tn-panel">
            <div className="flex h-[35px] items-center px-4 text-xs font-semibold uppercase tracking-wide text-tn-fg">
              {activityTab === 'explorer' ? 'EXPLORATEUR' : activityTab === 'search' ? 'RECHERCHER' : activityTab === 'run' ? 'EXÉCUTER ET DÉBOGUER' : 'EXTENSIONS'}
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              {activityTab === 'explorer' && (
                <ExplorerTree rootPath={explorerRootPath} entries={explorerTree} />
              )}

              {activityTab === 'search' && (
                <div className="px-4 py-2">
                  <div className="relative mb-4 flex items-center">
                    <input
                      className="w-full rounded border border-tn-border bg-tn-bg py-1 pl-2 pr-6 text-[13px] text-tn-fg placeholder-tn-muted outline-none focus:border-tn-accent"
                      placeholder="Rechercher..."
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                    />
                    <Search size={14} className="absolute right-2 text-tn-muted" />
                  </div>
                  {searchResults.length > 0 && (
                    <div className="mb-4">
                      <div className="mb-1 text-xs font-semibold text-tn-muted">{searchResults.length} résultats créés</div>
                      <div className="space-y-[1px]">
                        {searchResults.map((result) => (
                          <div key={`s-${result.n}`} className="cursor-pointer truncate rounded px-2 py-1 text-[13px] text-tn-fg hover:bg-tn-panel2">
                            <span className="mr-2 text-tn-accent">L{result.n}</span>
                            <span className="text-tn-muted">{result.line.trim()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {outline.length > 0 && (
                    <div>
                      <div className="mb-1 text-xs font-semibold text-tn-muted">Plan du fichier</div>
                      <div className="space-y-[1px]">
                        {outline.map((item) => (
                          <div key={`o-${item.n}`} className="cursor-pointer truncate rounded px-2 py-1 text-[13px] text-tn-accent hover:bg-tn-panel2">
                            {item.line.trim()}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activityTab === 'run' && (
                <div className="px-4 py-2">
                  <div className="mb-6 flex gap-2">
                    <button className="flex flex-1 items-center justify-center gap-2 rounded bg-tn-accent py-1.5 text-[13px] font-medium text-tn-bg hover:opacity-90 disabled:opacity-50" disabled={!runEnabled} onClick={() => void runCurrent()}>
                      <Play size={14} /> Run
                    </button>
                    <button className="flex flex-1 items-center justify-center gap-2 rounded bg-tn-warn py-1.5 text-[13px] font-medium text-tn-bg hover:opacity-90 disabled:opacity-50" disabled={!runEnabled} onClick={() => void debugCurrent()}>
                      <Bug size={14} /> Debug
                    </button>
                  </div>
                  <div className="mb-2">
                    <div className="mb-2 text-xs font-semibold uppercase text-tn-muted">Breakpoints</div>
                    {breakpoints.length === 0 ? (
                      <div className="text-[13px] text-tn-muted italic">Aucun point d'arrêt</div>
                    ) : (
                      <div className="space-y-1">
                        {breakpoints.sort((a, b) => a - b).map((line) => (
                          <div key={line} className="flex items-center gap-2 rounded px-2 py-1 hover:bg-tn-panel2">
                            <div className="h-2.5 w-2.5 rounded-full bg-tn-danger" />
                            <span className="text-[13px] text-tn-fg">Ligne {line}</span>
                            <button className="ml-auto text-tn-muted hover:text-tn-danger" onClick={() => toggleBreakpoint(line)}>
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activityTab === 'extensions' && (
                <div className="px-4 py-4 text-center text-[13px] text-tn-muted">
                  Extensions Marketplace (Bientôt disponible)
                </div>
              )}
            </div>
          </div>
        )}

        {/* Editor & Panel Area */}
        <div className="flex flex-1 flex-col overflow-hidden bg-tn-bg">
          {/* Editor Area */}
          <div className="flex flex-1 flex-col overflow-hidden relative">
            {/* Editor Tabs */}
            <div className="flex h-[35px] shrink-0 items-center overflow-x-auto bg-tn-panel2">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => setActiveDoc(doc.id)}
                  className={clsx(
                    'group relative flex h-full cursor-pointer items-center gap-2 border-r border-tn-border px-3 pr-8 min-w-[120px] transition-colors',
                    doc.id === activeDoc?.id ? 'bg-tn-bg text-tn-accent' : 'bg-tn-panel2 text-tn-muted hover:bg-tn-panel',
                  )}
                >
                  {doc.id === activeDoc?.id && <div className="absolute top-0 left-0 w-full h-[2px] bg-tn-accent" />}
                  <FileCode2 size={14} className={doc.id === activeDoc?.id ? 'text-tn-accent' : 'text-tn-success'} />
                  <span className="text-[13px] truncate">{doc.name}</span>
                  <div className="absolute right-2 flex h-5 w-5 items-center justify-center rounded hover:bg-tn-border">
                    {doc.dirty ? (
                      <div className="h-2 w-2 rounded-full bg-tn-fg group-hover:hidden" />
                    ) : null}
                    <X
                      size={14}
                      className={clsx(doc.dirty ? 'hidden group-hover:block' : 'opacity-0 group-hover:opacity-100')}
                      onClick={(e) => { e.stopPropagation(); closeDoc(doc.id) }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Breadcrumbs */}
            {activeDoc && (
              <div className="flex h-[22px] shrink-0 items-center gap-1 border-b border-tn-bg bg-tn-bg px-4 text-[12px] text-tn-muted">
                <span>leaforge</span>
                <span>/</span>
                <span>src</span>
                <span>/</span>
                <span className="text-tn-fg">{activeDoc.name}</span>
              </div>
            )}

            {/* Monaco Editor Container */}
            <div className="flex-1 overflow-hidden" id="editor-container">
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
              ) : (
                <div className="flex h-full items-center justify-center text-tn-muted">
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-2xl bg-tn-panel2">
                      <div className="h-10 w-10 opacity-50" />
                    </div>
                    <p className="text-sm">Appuyez sur <span className="rounded bg-tn-panel2 px-1 py-0.5 text-tn-accent">Ctrl+N</span> pour créer un fichier</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Panel */}
          <div className="h-[280px] shrink-0 border-t border-tn-border bg-tn-bg">
            <ConsolePanel
              lines={consoleLines}
              runtime={runtime}
              inputDraft={runtimeInputDraft}
              onInputDraftChange={setRuntimeInputDraft}
              onSubmitInput={submitRuntimeInput}
            />
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex h-[22px] shrink-0 items-center justify-between bg-[#1e2030] px-3 border-t border-[#131421] text-[11px] text-tn-fg">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 hover:bg-white/10 px-1 cursor-pointer rounded">
            <Terminal size={12} />
            <span>LEAForge</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hover:bg-white/10 px-1 cursor-pointer rounded">Ln {runtime.pointerLine ?? 1}, Col 1</div>
          <div className="hover:bg-white/10 px-1 cursor-pointer rounded">UTF-8</div>
          <div className="hover:bg-white/10 px-1 cursor-pointer rounded">LEA</div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="flex max-h-[80vh] w-[800px] flex-col overflow-hidden rounded-lg border border-tn-border bg-tn-panel shadow-2xl">
            <div className="flex items-center justify-between border-b border-tn-border px-4 py-3 bg-tn-panel2">
              <h2 className="font-semibold text-tn-fg">Settings</h2>
              <button className="text-tn-muted hover:text-tn-fg" onClick={() => setSettingsVisible(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="flex flex-1 overflow-hidden">
              <div className="w-[200px] border-r border-tn-border bg-tn-panel p-2">
                <div className="rounded bg-tn-panel2 px-3 py-1.5 text-[13px] text-tn-fg">Commonly Used</div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 text-[13px]">
                <div className="space-y-6">
                  {/* Editor Settings */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-tn-accent border-b border-tn-border pb-1">Editor Settings</h3>
                    <div className="grid gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-tn-fg">Font Family</span>
                        <input 
                          className="w-48 rounded border border-tn-border bg-tn-bg px-2 py-1 text-tn-fg outline-none focus:border-tn-accent" 
                          value={settings.fontFamily} 
                          onChange={(e) => void applySettings({ ...settings, fontFamily: e.target.value })} 
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-tn-fg">Font Size</span>
                        <input 
                          type="number" 
                          className="w-48 rounded border border-tn-border bg-tn-bg px-2 py-1 text-tn-fg outline-none focus:border-tn-accent" 
                          value={settings.fontSize} 
                          onChange={(e) => void applySettings({ ...settings, fontSize: Number(e.target.value) || 14 })} 
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-tn-fg">Tab Size</span>
                        <input 
                          type="number" 
                          className="w-48 rounded border border-tn-border bg-tn-bg px-2 py-1 text-tn-fg outline-none focus:border-tn-accent" 
                          value={settings.tabSize} 
                          onChange={(e) => void applySettings({ ...settings, tabSize: Number(e.target.value) || 2 })} 
                        />
                      </div>
                      <label className="flex items-center gap-2 text-tn-fg cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="accent-tn-accent" 
                          checked={settings.minimap} 
                          onChange={(e) => void applySettings({ ...settings, minimap: e.target.checked })} 
                        />
                        Enable Minimap
                      </label>
                      <label className="flex items-center gap-2 text-tn-fg cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="accent-tn-accent" 
                          checked={settings.autoSave} 
                          onChange={(e) => void applySettings({ ...settings, autoSave: e.target.checked })} 
                        />
                        Auto Save
                      </label>
                    </div>
                  </div>
                  {/* Keybindings */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-tn-accent border-b border-tn-border pb-1">Keybindings</h3>
                    <div className="grid gap-3">
                      {(Object.keys(draftKeybindings) as Array<keyof KeybindingMap>).map((key) => (
                        <div key={key} className="flex items-center justify-between">
                          <span className="capitalize text-tn-fg">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                          <input
                            className="w-48 rounded border border-tn-border bg-tn-bg px-2 py-1 text-tn-success font-mono text-xs outline-none focus:border-tn-accent uppercase text-center"
                            value={draftKeybindings[key]}
                            onChange={(e) => setDraftKeybindings((prev) => ({ ...prev, [key]: e.target.value }))}
                          />
                        </div>
                      ))}
                      <div className="pt-2 flex justify-end">
                        <button 
                          className="rounded bg-tn-accent px-4 py-1.5 text-tn-bg font-medium hover:opacity-90 transition-opacity" 
                          onClick={() => { void applyKeybindings(draftKeybindings); setSettingsVisible(false); }}
                        >
                          Save Keybindings
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
