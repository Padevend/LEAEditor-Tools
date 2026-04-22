import { useMemo, useState, useEffect, useRef } from 'react'
import type { FsEntry } from '@shared/types/ide'
import { useWorkspaceStore } from '@entities/workspace/model/workspaceStore'
import { FileCode2, FileText, Braces, Table, Image, Folder, FolderOpen, File, ChevronRight, FilePlus, FolderPlus, RotateCcw } from 'lucide-react'

// Icon mapping based on specs
function getIconForFile(name: string) {
  const ext = name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'lea': return <FileCode2 size={14} color="#7aa2f7" />
    case 'txt': return <FileText size={14} color="#9aa5ce" />
    case 'md': return <FileText size={14} color="#7dcfff" />
    case 'json': return <Braces size={14} color="#e0af68" />
    case 'csv': return <Table size={14} color="#9ece6a" />
    case 'png': case 'jpg': case 'jpeg': case 'gif': case 'svg': return <Image size={14} color="#bb9af7" />
    case 'pdf': return <FileText size={14} color="#f7768e" />
    default: return <File size={14} color="#565f89" />
  }
}

type Props = {
  rootPath: string | null
  entries: FsEntry[]
}

type TreeProps = {
  entry: FsEntry
  depth: number
}

function NodeRow({ entry, depth }: TreeProps) {
  const explorerExpandedDirs = useWorkspaceStore((s) => s.explorerExpandedDirs)
  const toggleExpandDir = useWorkspaceStore((s) => s.toggleExpandDir)
  const openFilePath = useWorkspaceStore((s) => s.openFilePath)
  const activeDocId = useWorkspaceStore((s) => s.activeDocId)
  const docs = useWorkspaceStore((s) => s.docs)
  const isDirectory = entry.type === 'directory'
  const expanded = isDirectory ? explorerExpandedDirs.has(entry.path) : false
  const activeDoc = docs.find(d => d.id === activeDocId)
  const isActive = !isDirectory && activeDoc?.path === entry.path

  return (
    <div>
      <div
        className="group flex cursor-pointer items-center py-[2px] pr-2 text-[13px] transition-colors"
        style={{
          paddingLeft: `${depth * 8 + 8}px`,
          backgroundColor: isActive ? '#1e2030' : 'transparent',
          color: isActive ? '#c0caf5' : '#a9b1d6',
          borderLeft: isActive ? '2px solid #7aa2f7' : '2px solid transparent'
        }}
        onMouseEnter={(e) => {
          if (!isActive) e.currentTarget.style.backgroundColor = '#1a1b26'
        }}
        onMouseLeave={(e) => {
          if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'
        }}
        onClick={() => {
          if (isDirectory) {
            toggleExpandDir(entry.path)
          } else {
            void openFilePath(entry.path)
          }
        }}
        onDoubleClick={() => {
          if (isDirectory) {
            toggleExpandDir(entry.path)
          }
        }}
      >
        <div className="flex flex-1 items-center gap-1.5" style={{ paddingLeft: isActive ? '0px' : '2px' }}>
          <span className="flex w-4 items-center justify-center text-[#565f89]">
            {isDirectory && (
              <ChevronRight
                size={14}
                style={{
                  transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
                  transition: 'transform 0.1s ease-in-out'
                }}
              />
            )}
          </span>
          {isDirectory ? (
            expanded ? <FolderOpen size={14} color="#e0af68" /> : <Folder size={14} color="#e0af68" />
          ) : getIconForFile(entry.name)}
          <span className="truncate">{entry.name}</span>
        </div>
      </div>
      {isDirectory && expanded && entry.children && (
        <div className="flex flex-col relative">
          <div className="absolute top-0 bottom-0 left-0 border-l border-[#292e42]" style={{ transform: `translateX(${depth * 8 + 14}px)` }} />
          {entry.children
            .sort((a, b) => {
              if (a.type === b.type) return a.name.localeCompare(b.name)
              return a.type === 'directory' ? -1 : 1
            })
            .map((child) => (
              <NodeRow key={child.path} entry={child} depth={depth + 1} />
            ))}
        </div>
      )}
    </div>
  )
}

export function ExplorerTree({ rootPath, entries }: Props) {
  const refreshExplorer = useWorkspaceStore((s) => s.refreshExplorer || (() => {}))

  return (
    <div className="flex h-full flex-col bg-[#16161e] text-[#a9b1d6]">
      {!rootPath ? (
        <div className="p-4 text-center text-sm text-[#565f89]">
          <p className="mb-4">Aucun dossier ouvert.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#a9b1d6] hover:bg-[#1a1b26] cursor-pointer">
            <span className="truncate" title={rootPath}>{rootPath.split('/').pop() || 'WORKSPACE'}</span>
            <div className="flex items-center gap-1 text-[#565f89]">
              <button 
                className="rounded p-[2px] hover:bg-[#24283b] hover:text-[#c0caf5]" 
                title="Nouveau fichier"
              >
                <FilePlus size={14} />
              </button>
              <button 
                className="rounded p-[2px] hover:bg-[#24283b] hover:text-[#c0caf5]" 
                title="Nouveau dossier"
              >
                <FolderPlus size={14} />
              </button>
              <button 
                className="rounded p-[2px] hover:bg-[#24283b] hover:text-[#c0caf5]" 
                onClick={(e) => { e.stopPropagation(); refreshExplorer() }}
                title="Actualiser"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto outline-none">
            <div className="flex flex-col text-[#a9b1d6]">
              {entries
                .sort((a, b) => {
                  if (a.type === b.type) return a.name.localeCompare(b.name)
                  return a.type === 'directory' ? -1 : 1
                })
                .map((entry) => (
                  <NodeRow key={entry.path} entry={entry} depth={0} />
                ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
