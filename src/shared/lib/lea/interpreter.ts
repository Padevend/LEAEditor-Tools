export type AstNode =
  | { kind: 'print'; expr: string; line: number }
  | { kind: 'read'; name: string; line: number }
  | { kind: 'assign'; name: string; expr: string; line: number }
  | { kind: 'if'; condition: string; thenBlock: AstNode[]; elseBlock: AstNode[]; line: number }
  | { kind: 'while'; condition: string; body: AstNode[]; line: number }
  | { kind: 'for'; variable: string; start: string; end: string; step?: string; body: AstNode[]; line: number }

export type ProgramAst = {
  name: string
  variables: string[]
  userTypes: string[]
  userFunctions: string[]
  body: AstNode[]
}

type ParseResult = { ast: ProgramAst; errors: string[] }

type RunOptions = {
  breakpoints?: number[]
  onStep?: (payload: { line: number; variables: Record<string, unknown>; output: string[] }) => void
  readInput?: (varName: string) => Promise<string>
  maxLoop?: number
}

export type RunResult = {
  output: string[]
  errors: string[]
  variables: Record<string, unknown>
  pausedAt?: number
  symbols: { types: string[]; functions: string[]; variables: string[] }
}

const reserved = new Set(['Algorithme', 'Variable', 'Début', 'Fin'])

function normalizeExpr(expr: string): string {
  return expr
    .replace(/\bET\b/gi, '&&')
    .replace(/\bOU\b/gi, '||')
    .replace(/\bNON\b/gi, '!')
    .replace(/\bVrai\b/gi, 'true')
    .replace(/\bFaux\b/gi, 'false')
    .replace(/([^<>!])=([^=])/g, '$1==$2')
}

function evalExpr(expr: string, vars: Record<string, unknown>): unknown {
  const prepared = normalizeExpr(expr)
  const names = Object.keys(vars)
  const values = Object.values(vars)
  return Function(...names, `return (${prepared});`)(...values)
}

function parseBlock(lines: string[], startIndex: number, stopWords: string[]): { nodes: AstNode[]; index: number; errors: string[] } {
  const nodes: AstNode[] = []
  const errors: string[] = []
  let index = startIndex

  while (index < lines.length) {
    const raw = lines[index]
    const line = raw.trim()
    const lineNo = index + 1

    if (!line || line.startsWith('//')) {
      index += 1
      continue
    }

    if (stopWords.some((word) => line.startsWith(word))) {
      return { nodes, index, errors }
    }

    const printMatch = line.match(/^Ecrire\s*\((.*)\)\s*$/) ?? line.match(/^Ecrire\s+(.+)$/)
    if (printMatch) {
      nodes.push({ kind: 'print', expr: printMatch[1].trim(), line: lineNo })
      index += 1
      continue
    }

    const readMatch = line.match(/^Lire\s*\((.+)\)\s*$/) ?? line.match(/^Lire\s+(.+)$/)
    if (readMatch) {
      nodes.push({ kind: 'read', name: readMatch[1].trim(), line: lineNo })
      index += 1
      continue
    }

    if (line.startsWith('Si ') && line.includes(' Alors')) {
      const condition = line.slice(3, line.indexOf(' Alors')).trim()
      const thenPart = parseBlock(lines, index + 1, ['Sinon', 'FinSi'])
      let elsePart: AstNode[] = []
      let endIndex = thenPart.index

      if (lines[thenPart.index]?.trim().startsWith('Sinon')) {
        const elseRes = parseBlock(lines, thenPart.index + 1, ['FinSi'])
        elsePart = elseRes.nodes
        endIndex = elseRes.index
        errors.push(...elseRes.errors)
      }

      if (!lines[endIndex]?.trim().startsWith('FinSi')) {
        errors.push(`Ligne ${lineNo}: FinSi manquant`)
      }

      nodes.push({ kind: 'if', condition, thenBlock: thenPart.nodes, elseBlock: elsePart, line: lineNo })
      errors.push(...thenPart.errors)
      index = endIndex + 1
      continue
    }

    if (line.startsWith('TantQue ') && line.includes(' Faire')) {
      const condition = line.slice(8, line.indexOf(' Faire')).trim()
      const bodyRes = parseBlock(lines, index + 1, ['FinTantQue'])
      let endIndex = bodyRes.index

      if (!lines[endIndex]?.trim().startsWith('FinTantQue')) {
        errors.push(`Ligne ${lineNo}: FinTantQue manquant`)
      }
      nodes.push({ kind: 'while', condition, body: bodyRes.nodes, line: lineNo })
      errors.push(...bodyRes.errors)
      index = endIndex + 1
      continue
    }

    if (line.startsWith('Pour ') && line.includes(' Faire')) {
      const match = line.match(/^Pour\s+([A-Za-z_][\w]*)\s*<-\s*(.+?)\s+A\s+(.+?)(?:\s+Pas\s+(.+?))?\s+Faire$/i);
      if (match) {
        const [, variable, start, end, step] = match;
        const bodyRes = parseBlock(lines, index + 1, ['FinPour']);
        let endIndex = bodyRes.index;

        if (!lines[endIndex]?.trim().startsWith('FinPour')) {
          errors.push(`Ligne ${lineNo}: FinPour manquant`);
        }
        nodes.push({ kind: 'for', variable, start: start.trim(), end: end.trim(), step: step?.trim(), body: bodyRes.nodes, line: lineNo });
        errors.push(...bodyRes.errors);
        index = endIndex + 1;
        continue;
      }
    }

    if (line.includes('<-')) {
      const parts = line.split('<-');
      const name = parts[0].trim();
      const expr = parts.slice(1).join('<-').trim();
      if (!name || !expr) {
        errors.push(`Ligne ${lineNo}: affectation invalide`)
      } else {
        nodes.push({ kind: 'assign', name, expr, line: lineNo })
      }
      index += 1
      continue
    }

    errors.push(`Ligne ${lineNo}: instruction inconnue "${line}"`)
    index += 1
  }

  return { nodes, index, errors }
}

export function parseLea(source: string): ParseResult {
  const lines = source.split('\n')
  const errors: string[] = []
  let name = 'SansNom'
  const variables: string[] = []
  const userTypes: string[] = []
  const userFunctions: string[] = []

  const algoLine = lines.find((line) => line.trim().startsWith('Algorithme'))
  if (algoLine) {
    name = algoLine.replace('Algorithme', '').trim() || 'SansNom'
  } else {
    errors.push('Entête Algorithme manquant')
  }

  let bodyStart = lines.findIndex((line) => line.trim() === 'Début')
  const finIndex = lines.findIndex((line) => line.trim() === 'Fin')

  if (bodyStart === -1) {
    errors.push('Début manquant')
    bodyStart = 0
  }
  if (finIndex === -1) {
    errors.push('Fin manquant')
  }

  const varStart = lines.findIndex((line) => line.trim() === 'Variable')
  if (varStart >= 0 && bodyStart > varStart) {
    for (let index = varStart + 1; index < bodyStart; index += 1) {
      const row = lines[index].trim()
      if (!row) continue
      const [left] = row.split(':')
      if (!left) continue
      left
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .forEach((item) => {
          if (!reserved.has(item)) variables.push(item)
        })
    }
  }

  lines.forEach((line) => {
    const clean = line.trim()
    const typeMatch = clean.match(/^(Type|Enregistrement)\s+([A-Za-z_][\w]*)/i)
    if (typeMatch) userTypes.push(typeMatch[2])

    const fnMatch = clean.match(/^(Fonction|Procedure)\s+([A-Za-z_][\w]*)/i)
    if (fnMatch) userFunctions.push(fnMatch[2])
  })

  const bodyLines = finIndex > bodyStart ? lines.slice(bodyStart + 1, finIndex) : lines.slice(bodyStart + 1)
  const parsed = parseBlock(bodyLines, 0, [])
  errors.push(...parsed.errors)

  return {
    ast: {
      name,
      variables,
      userTypes: [...new Set(userTypes)],
      userFunctions: [...new Set(userFunctions)],
      body: parsed.nodes,
    },
    errors,
  }
}

function parseInput(raw: string): unknown {
  const value = raw.trim()
  if (/^-?\d+$/.test(value)) return Number(value)
  if (/^-?\d+\.\d+$/.test(value)) return Number(value)
  if (/^(vrai|true)$/i.test(value)) return true
  if (/^(faux|false)$/i.test(value)) return false
  return value
}

async function executeNodes(nodes: AstNode[], vars: Record<string, unknown>, out: string[], options: Required<RunOptions>, runtime: { pausedAt?: number; shouldPause: boolean }): Promise<void> {
  for (const node of nodes) {
    options.onStep({ line: node.line, variables: { ...vars }, output: [...out] })

    if (options.breakpoints.includes(node.line)) {
      runtime.pausedAt = node.line
      runtime.shouldPause = true
      return
    }

    if (node.kind === 'print') {
      try {
        const value = evalExpr(node.expr, vars)
        out.push(String(value))
      } catch {
        out.push(node.expr.replace(/^\"|\"$/g, ''))
      }
      continue
    }

    if (node.kind === 'read') {
      const entered = await options.readInput(node.name)
      vars[node.name] = parseInput(entered)
      continue
    }

    if (node.kind === 'assign') {
      vars[node.name] = evalExpr(node.expr, vars)
      continue
    }

    if (node.kind === 'if') {
      const cond = Boolean(evalExpr(node.condition, vars))
      await executeNodes(cond ? node.thenBlock : node.elseBlock, vars, out, options, runtime)
      if (runtime.shouldPause) return
      continue
    }

    if (node.kind === 'while') {
      let guard = 0
      while (Boolean(evalExpr(node.condition, vars))) {
        guard += 1
        if (guard > options.maxLoop) {
          out.push('Arrêt sécurité: boucle potentiellement infinie')
          return
        }
        await executeNodes(node.body, vars, out, options, runtime)
        if (runtime.shouldPause) return
      }
      continue
    }

    if (node.kind === 'for') {
      const start = Number(evalExpr(node.start, vars));
      const end = Number(evalExpr(node.end, vars));
      const step = node.step ? Number(evalExpr(node.step, vars)) : 1;
      
      let guard = 0;
      for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
        vars[node.variable] = i;
        guard += 1;
        if (guard > options.maxLoop) {
          out.push('Arrêt sécurité: boucle potentiellement infinie');
          return;
        }
        await executeNodes(node.body, vars, out, options, runtime);
        if (runtime.shouldPause) return;
      }
      continue;
    }
  }
}

export async function runLea(source: string, options: RunOptions = {}): Promise<RunResult> {
  const parsed = parseLea(source)
  if (parsed.errors.length > 0) {
    return {
      output: [],
      errors: parsed.errors,
      variables: {},
      symbols: { types: parsed.ast.userTypes, functions: parsed.ast.userFunctions, variables: parsed.ast.variables },
    }
  }

  const vars: Record<string, unknown> = {}
  parsed.ast.variables.forEach((name) => {
    vars[name] = 0
  })

  const output: string[] = []
  const runtime = { pausedAt: undefined as number | undefined, shouldPause: false }
  const safeOptions: Required<RunOptions> = {
    breakpoints: options.breakpoints ?? [],
    onStep: options.onStep ?? (() => undefined),
    readInput: options.readInput ?? (async () => '0'),
    maxLoop: options.maxLoop ?? 100000,
  }

  try {
    await executeNodes(parsed.ast.body, vars, output, safeOptions, runtime)
    return {
      output,
      errors: [],
      variables: vars,
      pausedAt: runtime.pausedAt,
      symbols: { types: parsed.ast.userTypes, functions: parsed.ast.userFunctions, variables: parsed.ast.variables },
    }
  } catch (error) {
    return {
      output,
      errors: [error instanceof Error ? error.message : 'Erreur runtime'],
      variables: vars,
      symbols: { types: parsed.ast.userTypes, functions: parsed.ast.userFunctions, variables: parsed.ast.variables },
    }
  }
}

export async function debugLea(source: string, breakpoints: number[], onStop: (line: number, vars: Record<string, unknown>, output: string[]) => void, readInput?: (varName: string) => Promise<string>): Promise<RunResult> {
  const result = await runLea(source, {
    breakpoints,
    readInput,
    onStep: ({ line, variables, output }) => {
      if (breakpoints.includes(line)) {
        onStop(line, variables, output)
      }
    },
  })
  return result
}
