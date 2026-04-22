import { useEffect, useRef } from 'react'
import * as monaco from 'monaco-editor'
import { setupLeaLanguage, updateLeaLanguageContext } from '@shared/lib/lea/language'
import { expandMacro } from '@shared/lib/lea/macros'

type Props = {
  value: string
  onChange: (value: string) => void
  breakpoints: number[]
  onToggleBreakpoint: (line: number) => void
  pointerLine: number | null
  fontSize: number
  fontFamily: string
  tabSize: number
  lineHeight: number
  minimap: boolean
  wordWrap: 'off' | 'on'
  smoothCaret: boolean
}

export function LeaEditor(props: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const modelRef = useRef<monaco.editor.ITextModel | null>(null)

  useEffect(() => {
    setupLeaLanguage()
    updateLeaLanguageContext(props.value)
    if (!containerRef.current) return

    modelRef.current = monaco.editor.createModel(props.value, 'lea')

    editorRef.current = monaco.editor.create(containerRef.current, {
      model: modelRef.current,
      theme: 'lea-tokyo-night',
      fontFamily: props.fontFamily,
      fontSize: props.fontSize,
      lineHeight: Math.round(props.fontSize * props.lineHeight),
      minimap: { enabled: props.minimap },
      automaticLayout: true,
      tabSize: props.tabSize,
      insertSpaces: true,
      formatOnPaste: true,
      formatOnType: true,
      smoothScrolling: true,
      scrollBeyondLastLine: false,
      cursorSmoothCaretAnimation: props.smoothCaret ? 'on' : 'off',
      wordWrap: props.wordWrap,
    })

    const changeSub = editorRef.current.onDidChangeModelContent(() => {
      const next = editorRef.current?.getValue() ?? ''
      updateLeaLanguageContext(next)
      if (next.trim() === '!algo') {
        const expanded = expandMacro(next)
        if (expanded) {
          editorRef.current?.setValue(expanded)
          props.onChange(expanded)
          return
        }
      }
      props.onChange(next)
    })

    const gutterSub = editorRef.current.onMouseDown((event) => {
      if (event.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS) {
        const line = event.target.position?.lineNumber
        if (line) props.onToggleBreakpoint(line)
      }
    })

    return () => {
      changeSub.dispose()
      gutterSub.dispose()
      editorRef.current?.dispose()
      modelRef.current?.dispose()
    }
  }, [])

  useEffect(() => {
    const editor = editorRef.current
    const model = modelRef.current
    if (!editor || !model) return

    if (model.getValue() !== props.value) {
      editor.executeEdits('sync', [{ range: model.getFullModelRange(), text: props.value }])
    }

    editor.updateOptions({
      fontFamily: props.fontFamily,
      fontSize: props.fontSize,
      tabSize: props.tabSize,
      lineHeight: Math.round(props.fontSize * props.lineHeight),
      minimap: { enabled: props.minimap },
      wordWrap: props.wordWrap,
      cursorSmoothCaretAnimation: props.smoothCaret ? 'on' : 'off',
    })

    const lineDecorations: any = props.breakpoints.map((line) => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: true,
        glyphMarginClassName: 'breakpoint-glyph',
        glyphMarginHoverMessage: { value: 'Breakpoint' },
      },
    }))

    if (props.pointerLine) {
      lineDecorations.push({
        range: new monaco.Range(props.pointerLine, 1, props.pointerLine, 1),
        options: {
          isWholeLine: true,
          className: 'active-line-highlight',
        },
      })
    }

    editorRef.current?.deltaDecorations([], lineDecorations)
  }, [props.value, props.breakpoints, props.pointerLine, props.fontSize, props.fontFamily, props.tabSize, props.lineHeight, props.minimap, props.wordWrap, props.smoothCaret])

  return <div ref={containerRef} className="h-full w-full" />
}
