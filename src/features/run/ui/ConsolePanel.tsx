import type { ConsoleLine, RuntimeState } from '@shared/types/ide'
import { Terminal, AlertCircle, FileOutput, XCircle, Trash2 } from 'lucide-react'
import { useWorkspaceStore } from '@entities/workspace/model/workspaceStore'

type Props = {
  lines: ConsoleLine[]
  runtime: RuntimeState
  inputDraft: string
  onInputDraftChange: (value: string) => void
  onSubmitInput: (s: string) => void
}

export function ConsolePanel({ lines, runtime, inputDraft, onInputDraftChange, onSubmitInput }: Props) {
  const abortRun = useWorkspaceStore((s) => s.abortRun)
  const setConsoleLines = useWorkspaceStore((s) => s.setConsoleLines)

  return (
    <div className="flex h-full w-full flex-col bg-[#1e2030] text-[13px] text-[#c0caf5]">
      <div className="flex h-[35px] items-center justify-between border-b border-[#292e42] bg-[#1a1b26] px-2">
        <div className="flex h-full text-[11px] font-semibold uppercase tracking-wider">
          <div className="flex cursor-pointer items-center gap-2 border-b-2 border-[#7aa2f7] px-4 text-[#c0caf5]">
            <Terminal size={14} /> Terminal
          </div>
          <div className="flex cursor-pointer items-center gap-2 border-b-2 border-transparent px-4 text-[#565f89] hover:text-[#c0caf5]">
            <AlertCircle size={14} /> Problèmes
          </div>
          <div className="flex cursor-pointer items-center gap-2 border-b-2 border-transparent px-4 text-[#565f89] hover:text-[#c0caf5]">
            <FileOutput size={14} /> Sortie
          </div>
        </div>
        <div className="flex items-center gap-2 pr-2">
          {runtime.status !== 'idle' && (
            <button 
              className="flex items-center gap-1 rounded px-2 py-1 text-[#f7768e] hover:bg-[#24283b]" 
              title="Stop"
              onClick={abortRun}
            >
              <XCircle size={14} /> <span className="text-[11px] uppercase">Stop</span>
            </button>
          )}
          <button 
            className="flex items-center gap-1 rounded px-2 py-1 text-[#565f89] hover:bg-[#24283b] hover:text-[#c0caf5]" 
            title="Vider la console"
            onClick={() => setConsoleLines([])}
          >
            <Trash2 size={14} /> <span className="text-[11px] uppercase">Vider</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 font-mono text-[13px]">
        {lines.map((line, idx) => {
          let color = '#c0caf5'
          switch (line.type) {
            case 'input': color = '#73daca'; break;
            case 'error': color = '#f7768e'; break;
            case 'system': color = '#565f89'; break;
            case 'debug': color = '#e0af68'; break;
          }
          return (
            <div key={idx} style={{ color }} className="mb-1 leading-relaxed">
              {line.type === 'system' ? <i>{line.text}</i> : line.text}
            </div>
          )
        })}

        {runtime.status === 'waiting_input' && (
          <div className="mt-2 flex items-center gap-2">
            <span style={{ color: '#7dcfff' }}>▶ Entrez la valeur de « {runtime.inputVar} » :</span>
            <input
              className="flex-1 border-b border-[#565f89] bg-transparent text-[#73daca] outline-none focus:border-[#7aa2f7]"
              value={inputDraft}
              onChange={(e) => onInputDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onSubmitInput(inputDraft)
                }
              }}
              autoFocus
            />
            <span style={{ color: '#565f89' }}>[↵]</span>
          </div>
        )}
      </div>
    </div>
  )
}
