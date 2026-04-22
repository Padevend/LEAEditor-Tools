import * as monaco from 'monaco-editor'
import { leaBuiltins, leaKeywords } from './keywords'
import { parseLea } from './interpreter'

let isRegistered = false
let dynamicTypes: string[] = []
let dynamicFunctions: string[] = []
let dynamicVariables: string[] = []

export function updateLeaLanguageContext(source: string): void {
  const parsed = parseLea(source)
  dynamicTypes = parsed.ast.userTypes
  dynamicFunctions = parsed.ast.userFunctions
  dynamicVariables = parsed.ast.variables
}

export function setupLeaLanguage(): void {
  if (isRegistered) return
  isRegistered = true

  monaco.languages.register({ id: 'lea' })

  monaco.languages.setMonarchTokensProvider('lea', {
    keywords: leaKeywords,
    builtins: leaBuiltins,
    customTypes: dynamicTypes,
    customFunctions: dynamicFunctions,
    customVariables: dynamicVariables,
    tokenizer: {
      root: [
        [/\/\/.*$/, 'comment'],
        [/\"([^\"\\]|\\.)*\"/, 'string'],
        [/\b[0-9]+(\.[0-9]+)?\b/, 'number'],
        [/[a-zA-Z_][\w]*/, {
          cases: {
            '@keywords': 'keyword',
            '@builtins': 'type.identifier',
            '@customTypes': 'type',
            '@customFunctions': 'function',
            '@customVariables': 'variable',
            '@default': 'identifier',
          },
        }],
        [/[{}()\[\]]/, 'delimiter.bracket'],
        [/<-|>=|<=|=|>|<|\+|-|\*|\//, 'operator'],
      ],
    },
  })

  monaco.languages.registerCompletionItemProvider('lea', {
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position)
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      }

      const suggestions = [...leaKeywords, ...leaBuiltins].map((label) => ({
        label,
        kind: monaco.languages.CompletionItemKind.Keyword,
        insertText: label,
        range,
      }))

      const symbolSuggestions = [
        ...dynamicTypes.map((label) => ({ label, kind: monaco.languages.CompletionItemKind.Class })),
        ...dynamicFunctions.map((label) => ({ label, kind: monaco.languages.CompletionItemKind.Function })),
        ...dynamicVariables.map((label) => ({ label, kind: monaco.languages.CompletionItemKind.Variable })),
      ].map((item) => ({ ...item, insertText: item.label, range }))

      return { suggestions: [...suggestions, ...symbolSuggestions] }
    },
  })

  monaco.editor.defineTheme('lea-tokyo-night', {
    base: 'hc-light',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '7aa2f7' },
      { token: 'string', foreground: '9ece6a' },
      { token: 'number', foreground: 'ff9e64' },
      { token: 'comment', foreground: '565f89' },
      { token: 'identifier', foreground: 'c0caf5' },
    ],
    colors: {
      'editor.background': '#1a1b26',
      'editor.foreground': '#c0caf5',
      'editorLineNumber.foreground': '#565f89',
      'editorCursor.foreground': '#7aa2f7',
      'editor.selectionBackground': '#283457',
      'editor.inactiveSelectionBackground': '#28345799',
      'editor.ligators': '#7aa2f7',
    },
  })
}
