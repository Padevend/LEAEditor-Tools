export type Doc = {
  id: string
  name: string
  path?: string
  content: string
  dirty: boolean
  isLea: boolean
}

export type ActivityTab = 'explorer' | 'search' | 'run' | 'extensions'

export type FsEntry = {
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FsEntry[]
  expanded?: boolean
}

export type Settings = {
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

export type RecentWorkspace = {
  path: string
  openedAt: number
}

export type KeybindingMap = {
  newFile: string
  openFile: string
  openFolder: string
  save: string
  run: string
  debug: string
  toggleExplorer: string
  quickOpen: string
}

export type ConsoleLine =
  | { type: 'output'; text: string }
  | { type: 'input'; text: string; varName: string }
  | { type: 'error'; text: string }
  | { type: 'system'; text: string }
  | { type: 'debug'; text: string; line: number }

export type RuntimeState = {
  status: 'idle' | 'running' | 'waiting_input' | 'debugging' | 'error' | 'finished'
  pointerLine: number | null
  inputVar: string | null
}
