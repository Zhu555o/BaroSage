import type { CSharpMemberKind, CSharpMemberRecord, CSharpSymbolKind, Realm } from '../types.ts'

export interface CSharpLineInfo {
  /** 1-based line number */
  lineNumber: number
  text: string
  /** Source text with comments and string/char literal bodies blanked to spaces (line length preserved). */
  codeOnly: string
  braceDepthBefore: number
  braceDepthAfter: number
  openBraces: number
  closeBraces: number
  directive: string | null
  realm: Realm
  conditionStack: string[]
}

export interface ExtractedCSharpType {
  namespace: string | null
  typeName: string
  fullName: string
  kind: CSharpSymbolKind
  startLine: number
  endLine: number
  isPartial: boolean
  modifiers: string[]
  baseTypes: string[]
  attributes: string[]
  docSummary: string | null
  realm: Realm
}

type LexerState =
  | { mode: 'code' }
  | { mode: 'block-comment' }
  | { mode: 'string'; verbatim: boolean; interpolated: boolean }
  | { mode: 'raw-string'; quoteCount: number; dollarCount: number }
  | { mode: 'char' }

interface InterpolationFrame {
  braceDepth: number
  verbatim: boolean
  rawQuoteCount: number
  rawDollarCount: number
}

interface ConditionalBranchFrame {
  condition: string
  savedDepth: number
  maxBranchDepth: number
  hasAlternativeBranch: boolean
}

function deriveRealm(conditionStack: string[], defaultRealm: Realm): Realm {
  for (let i = conditionStack.length - 1; i >= 0; i--) {
    const cond = conditionStack[i]
    const hasNotClient = /!\s*\(?\s*CLIENT\b/.test(cond)
    const hasNotServer = /!\s*\(?\s*SERVER\b/.test(cond)
    const hasClient = /\bCLIENT\b/.test(cond) && !hasNotClient
    const hasServer = /\bSERVER\b/.test(cond) && !hasNotServer

    if ((hasClient && !hasServer) || (hasNotServer && !hasNotClient)) {
      return 'client'
    }
    if ((hasServer && !hasClient) || (hasNotClient && !hasNotServer)) {
      return 'server'
    }
  }
  return defaultRealm
}

function negateCondition(condition: string): string {
  const trimmed = condition.trim()
  if (trimmed.startsWith('!(') && trimmed.endsWith(')')) {
    return trimmed.slice(2, -1).trim()
  }
  if (trimmed.startsWith('!')) {
    return trimmed.slice(1).trim()
  }
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed)) {
    return `!${trimmed}`
  }
  return `!(${trimmed})`
}

function countRepeated(str: string, start: number, ch: string): number {
  let count = 0
  while (start + count < str.length && str[start + count] === ch) {
    count += 1
  }
  return count
}

/**
 * Tokenizes real-world C# source line-by-line while properly ignoring braces inside
 * comments, strings (`"..."`, `@"..."`, `$"..."`, `$@"..."`, `"""..."""`), char literals,
 * and handling `#if`/`#elif`/`#else`/`#endif` branch depth saving so sibling branches
 * never corrupt brace depth tracking.
 */
export function tokenizeCSharpLines(
  source: string,
  defaultRealm: Realm = 'shared',
): CSharpLineInfo[] {
  const rawLines = source.split(/\r?\n/)
  const results: CSharpLineInfo[] = []

  let state: LexerState = { mode: 'code' }
  const interpStack: InterpolationFrame[] = []
  const condStack: ConditionalBranchFrame[] = []
  let depth = 0

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const text = rawLines[lineIdx]
    const trimmed = text.trim()
    const braceDepthBefore = depth
    let openBraces = 0
    let closeBraces = 0
    let directive: string | null = null

    if (state.mode === 'code' && trimmed.startsWith('#')) {
      directive = trimmed
      const ppMatch = trimmed.match(/^#\s*(if|elif|else|endif)\b(.*)$/)
      if (ppMatch) {
        const kw = ppMatch[1]
        const expr = ppMatch[2].trim()
        if (kw === 'if') {
          condStack.push({
            condition: expr,
            savedDepth: depth,
            maxBranchDepth: depth,
            hasAlternativeBranch: false,
          })
        } else if (kw === 'elif' && condStack.length > 0) {
          const top = condStack[condStack.length - 1]
          top.hasAlternativeBranch = true
          top.maxBranchDepth = Math.max(top.maxBranchDepth, depth)
          depth = top.savedDepth
          top.condition = expr
        } else if (kw === 'else' && condStack.length > 0) {
          const top = condStack[condStack.length - 1]
          top.hasAlternativeBranch = true
          top.maxBranchDepth = Math.max(top.maxBranchDepth, depth)
          depth = top.savedDepth
          top.condition = negateCondition(top.condition)
        } else if (kw === 'endif' && condStack.length > 0) {
          const top = condStack.pop()!
          if (top.hasAlternativeBranch) {
            depth = Math.max(top.maxBranchDepth, depth)
          }
        }
      }

      const conditionList = condStack.map(c => c.condition)
      results.push({
        lineNumber: lineIdx + 1,
        text,
        codeOnly: ' '.repeat(text.length),
        braceDepthBefore,
        braceDepthAfter: depth,
        openBraces: 0,
        closeBraces: 0,
        directive,
        realm: deriveRealm(conditionList, defaultRealm),
        conditionStack: conditionList,
      })
      continue
    }

    const codeChars: string[] = new Array(text.length)
    let i = 0

    while (i < text.length) {
      const ch = text[i]
      const next = text[i + 1]

      if (state.mode === 'block-comment') {
        if (ch === '*' && next === '/') {
          codeChars[i] = ' '
          codeChars[i + 1] = ' '
          i += 2
          state = { mode: 'code' }
        } else {
          codeChars[i] = ' '
          i += 1
        }
        continue
      }

      if (state.mode === 'char') {
        codeChars[i] = ' '
        if (ch === '\\' && i + 1 < text.length) {
          codeChars[i + 1] = ' '
          i += 2
          continue
        }
        if (ch === "'") {
          state = { mode: 'code' }
        }
        i += 1
        continue
      }

      if (state.mode === 'string') {
        codeChars[i] = ' '
        if (state.interpolated) {
          if (ch === '{') {
            if (next === '{') {
              codeChars[i + 1] = ' '
              i += 2
              continue
            }
            interpStack.push({
              braceDepth: 0,
              verbatim: state.verbatim,
              rawQuoteCount: 0,
              rawDollarCount: 0,
            })
            state = { mode: 'code' }
            i += 1
            continue
          }
          if (ch === '}' && next === '}') {
            codeChars[i + 1] = ' '
            i += 2
            continue
          }
        }
        if (state.verbatim) {
          if (ch === '"' && next === '"') {
            codeChars[i + 1] = ' '
            i += 2
            continue
          }
          if (ch === '"') {
            state = { mode: 'code' }
          }
        } else {
          if (ch === '\\' && i + 1 < text.length) {
            codeChars[i + 1] = ' '
            i += 2
            continue
          }
          if (ch === '"') {
            state = { mode: 'code' }
          }
        }
        i += 1
        continue
      }

      if (state.mode === 'raw-string') {
        if (state.dollarCount > 0 && ch === '{') {
          const openRun = countRepeated(text, i, '{')
          if (openRun >= state.dollarCount) {
            for (let k = 0; k < openRun; k++) codeChars[i + k] = ' '
            interpStack.push({
              braceDepth: 0,
              verbatim: false,
              rawQuoteCount: state.quoteCount,
              rawDollarCount: state.dollarCount,
            })
            state = { mode: 'code' }
            i += openRun
            continue
          }
        }
        if (ch === '"') {
          const run = countRepeated(text, i, '"')
          for (let k = 0; k < run; k++) codeChars[i + k] = ' '
          if (run >= state.quoteCount) {
            state = { mode: 'code' }
          }
          i += run
          continue
        }
        codeChars[i] = ' '
        i += 1
        continue
      }

      // state.mode === 'code'
      if (ch === '/' && next === '/') {
        for (let k = i; k < text.length; k++) codeChars[k] = ' '
        break
      }

      if (ch === '/' && next === '*') {
        codeChars[i] = ' '
        codeChars[i + 1] = ' '
        i += 2
        state = { mode: 'block-comment' }
        continue
      }

      if (ch === "'") {
        codeChars[i] = ' '
        state = { mode: 'char' }
        i += 1
        continue
      }

      // Raw / interpolated / verbatim strings
      if (ch === '$' || ch === '@' || ch === '"') {
        if (ch === '$') {
          const dollarCount = countRepeated(text, i, '$')
          const quoteRun = countRepeated(text, i + dollarCount, '"')
          if (quoteRun >= 3) {
            for (let k = 0; k < dollarCount + quoteRun; k++) codeChars[i + k] = ' '
            state = { mode: 'raw-string', quoteCount: quoteRun, dollarCount }
            i += dollarCount + quoteRun
            continue
          }
          if (text[i + dollarCount] === '"') {
            for (let k = 0; k <= dollarCount; k++) codeChars[i + k] = ' '
            state = { mode: 'string', verbatim: false, interpolated: true }
            i += dollarCount + 1
            continue
          }
          if (dollarCount === 1 && next === '@' && text[i + 2] === '"') {
            codeChars[i] = ' '
            codeChars[i + 1] = ' '
            codeChars[i + 2] = ' '
            state = { mode: 'string', verbatim: true, interpolated: true }
            i += 3
            continue
          }
        } else if (ch === '@') {
          if (next === '"') {
            codeChars[i] = ' '
            codeChars[i + 1] = ' '
            state = { mode: 'string', verbatim: true, interpolated: false }
            i += 2
            continue
          }
          if (next === '$' && text[i + 2] === '"') {
            codeChars[i] = ' '
            codeChars[i + 1] = ' '
            codeChars[i + 2] = ' '
            state = { mode: 'string', verbatim: true, interpolated: true }
            i += 3
            continue
          }
        } else if (ch === '"') {
          const quoteRun = countRepeated(text, i, '"')
          if (quoteRun >= 3) {
            for (let k = 0; k < quoteRun; k++) codeChars[i + k] = ' '
            state = { mode: 'raw-string', quoteCount: quoteRun, dollarCount: 0 }
            i += quoteRun
            continue
          }
          codeChars[i] = ' '
          state = { mode: 'string', verbatim: false, interpolated: false }
          i += 1
          continue
        }
      }

      // If inside an interpolated expression hole `{ ... }`, track its local braces separately.
      if (interpStack.length > 0) {
        const frame = interpStack[interpStack.length - 1]
        if (ch === '{') {
          frame.braceDepth += 1
          codeChars[i] = ' '
          i += 1
          continue
        }
        if (ch === '}') {
          if (frame.braceDepth === 0) {
            const closeRun = frame.rawDollarCount > 0 ? countRepeated(text, i, '}') : 1
            for (let k = 0; k < closeRun; k++) codeChars[i + k] = ' '
            if (closeRun >= (frame.rawDollarCount || 1)) {
              interpStack.pop()
              if (frame.rawQuoteCount > 0) {
                state = {
                  mode: 'raw-string',
                  quoteCount: frame.rawQuoteCount,
                  dollarCount: frame.rawDollarCount,
                }
              } else {
                state = {
                  mode: 'string',
                  verbatim: frame.verbatim,
                  interpolated: true,
                }
              }
            }
            i += closeRun
            continue
          }
          frame.braceDepth -= 1
          codeChars[i] = ' '
          i += 1
          continue
        }
      }

      if (ch === '{') {
        depth += 1
        openBraces += 1
      } else if (ch === '}') {
        depth = Math.max(0, depth - 1)
        closeBraces += 1
      }

      codeChars[i] = ch
      i += 1
    }

    const conditionList = condStack.map(c => c.condition)
    results.push({
      lineNumber: lineIdx + 1,
      text,
      codeOnly: codeChars.join(''),
      braceDepthBefore,
      braceDepthAfter: depth,
      openBraces,
      closeBraces,
      directive,
      realm: deriveRealm(conditionList, defaultRealm),
      conditionStack: conditionList,
    })
  }

  return results
}

/**
 * Finds the 1-based inclusive ending line of a declaration starting at `startLine`.
 * Supports brace blocks `{ ... }`, expression-bodied members `=> ...;`, and `;`-terminated signatures.
 */
export function findBlockEndLine(lines: CSharpLineInfo[], startLine: number): number {
  const startIdx = Math.max(0, startLine - 1)
  if (startIdx >= lines.length) return startLine

  const baseDepth = lines[startIdx].braceDepthBefore
  let sawOpenBrace = false

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i]
    if (line.directive !== null) continue

    if (!sawOpenBrace) {
      if (line.openBraces > 0) {
        sawOpenBrace = true
        if (line.braceDepthAfter <= baseDepth) {
          return line.lineNumber
        }
      } else if (line.codeOnly.includes(';')) {
        return line.lineNumber
      }
    } else if (line.braceDepthAfter <= baseDepth && line.closeBraces > 0) {
      return line.lineNumber
    }
  }

  return lines[lines.length - 1]?.lineNumber ?? startLine
}

function stripXmlTags(input: string): string {
  return input
    .replace(/<see\s+cref="([^"]+)"\s*\/>/gi, '$1')
    .replace(/<paramref\s+name="([^"]+)"\s*\/>/gi, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractLeadingDocComment(
  lines: CSharpLineInfo[],
  declLine: number,
): string | null {
  const docLines: string[] = []
  let idx = declLine - 2 // 0-based line immediately above declLine

  // Skip attributes and blank lines directly above declaration.
  while (idx >= 0) {
    const trimmed = lines[idx].text.trim()
    if (trimmed === '' || trimmed.startsWith('[') || lines[idx].directive !== null) {
      idx -= 1
      continue
    }
    break
  }

  while (idx >= 0) {
    const trimmed = lines[idx].text.trim()
    if (trimmed.startsWith('///')) {
      docLines.unshift(trimmed.slice(3).trim())
      idx -= 1
      continue
    }
    break
  }

  if (docLines.length === 0) return null

  const joined = docLines.join('\n')
  const summaryMatch = joined.match(/<summary>([\s\S]*?)<\/summary>/i)
  const raw = summaryMatch ? summaryMatch[1] : joined
  const cleaned = stripXmlTags(raw)
  return cleaned.length > 0 ? cleaned : null
}

export function extractLeadingAttributes(
  lines: CSharpLineInfo[],
  declLine: number,
): string[] {
  const attrs: string[] = []
  let idx = declLine - 2

  while (idx >= 0) {
    const trimmed = lines[idx].text.trim()
    if (trimmed === '' || lines[idx].directive !== null) {
      idx -= 1
      continue
    }
    if (trimmed.startsWith('[')) {
      attrs.unshift(trimmed)
      idx -= 1
      continue
    }
    break
  }

  return attrs
}

const NAMESPACE_REGEX = /^\s*namespace\s+([A-Za-z_][A-Za-z0-9_.]*)\s*(;|\{)?/

const TYPE_DECL_REGEX =
  /^\s*((?:(?:public|private|protected|internal|abstract|sealed|static|partial|readonly|unsafe|new|file|ref)\s+)*)(record\s+struct|record\s+class|record|class|struct|interface|enum)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s*<[^>]+>)?(?:\s*\([^)]*\))?(?:\s*:\s*([^{;]+))?/

const DELEGATE_DECL_REGEX =
  /^\s*((?:(?:public|private|protected|internal|new|unsafe|file)\s+)*)delegate\s+[^(;]+\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s*<[^>]+>)?\s*\(/

function parseBaseTypes(raw: string | undefined): string[] {
  if (!raw) return []
  const cleaned = raw.replace(/\bwhere\b[\s\S]*$/, '').trim()
  if (cleaned.length === 0) return []
  const result: string[] = []
  let angleDepth = 0
  let current = ''
  for (const ch of cleaned) {
    if (ch === '<') angleDepth += 1
    else if (ch === '>') angleDepth = Math.max(0, angleDepth - 1)
    if (ch === ',' && angleDepth === 0) {
      const part = current.trim()
      if (part) result.push(part)
      current = ''
    } else {
      current += ch
    }
  }
  const tail = current.trim()
  if (tail) result.push(tail)
  return result
}

export function extractCSharpTypes(
  source: string,
  defaultRealm: Realm = 'shared',
): ExtractedCSharpType[] {
  const lines = tokenizeCSharpLines(source, defaultRealm)
  const types: ExtractedCSharpType[] = []

  const nsStack: Array<{ name: string; braceDepth: number | null; enteredBody: boolean }> = []
  const typeStack: Array<{ name: string; braceDepth: number; enteredBody: boolean }> = []

  for (const line of lines) {
    if (line.directive !== null) continue

    while (
      typeStack.length > 0 &&
      typeStack[typeStack.length - 1].enteredBody &&
      line.braceDepthBefore <= typeStack[typeStack.length - 1].braceDepth
    ) {
      typeStack.pop()
    }
    while (
      nsStack.length > 0 &&
      nsStack[nsStack.length - 1].braceDepth !== null &&
      nsStack[nsStack.length - 1].enteredBody &&
      line.braceDepthBefore <= nsStack[nsStack.length - 1].braceDepth!
    ) {
      nsStack.pop()
    }

    // Mark Allman-style namespace/type entries as entered once their opening `{` is crossed.
    for (const entry of typeStack) {
      if (!entry.enteredBody && line.braceDepthAfter > entry.braceDepth) {
        entry.enteredBody = true
      }
    }
    for (const entry of nsStack) {
      if (entry.braceDepth !== null && !entry.enteredBody && line.braceDepthAfter > entry.braceDepth) {
        entry.enteredBody = true
      }
    }

    const nsMatch = line.codeOnly.match(NAMESPACE_REGEX)
    if (nsMatch) {
      const isFileScoped = nsMatch[2] === ';'
      nsStack.push({
        name: nsMatch[1],
        braceDepth: isFileScoped ? null : line.braceDepthBefore,
        enteredBody: isFileScoped || line.braceDepthAfter > line.braceDepthBefore,
      })
      continue
    }

    const typeMatch = line.codeOnly.match(TYPE_DECL_REGEX)
    if (typeMatch) {
      const modifiersRaw = typeMatch[1].trim()
      const modifiers = modifiersRaw ? modifiersRaw.split(/\s+/) : []
      const kind = typeMatch[2].replace(/\s+/g, ' ') as CSharpSymbolKind
      const typeName = typeMatch[3]
      const baseTypes = parseBaseTypes(typeMatch[4])

      // Skip false positives like `class` constraints inside `where T : class`.
      if (/\bwhere\b/.test(line.codeOnly.slice(0, line.codeOnly.indexOf(kind)))) {
        continue
      }

      const ns = nsStack.length > 0 ? nsStack.map(n => n.name).join('.') : null
      const parentChain = typeStack.map(t => t.name)
      const fullName = [ns, ...parentChain, typeName].filter(Boolean).join('.')
      const endLine = findBlockEndLine(lines, line.lineNumber)

      types.push({
        namespace: ns,
        typeName,
        fullName,
        kind,
        startLine: line.lineNumber,
        endLine,
        isPartial: modifiers.includes('partial'),
        modifiers,
        baseTypes,
        attributes: extractLeadingAttributes(lines, line.lineNumber),
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        realm: line.realm,
      })

      if (endLine > line.lineNumber || line.openBraces > 0) {
        typeStack.push({
          name: typeName,
          braceDepth: line.braceDepthBefore,
          enteredBody: line.braceDepthAfter > line.braceDepthBefore,
        })
      }
      continue
    }

    const delegateMatch = line.codeOnly.match(DELEGATE_DECL_REGEX)
    if (delegateMatch) {
      const modifiersRaw = delegateMatch[1].trim()
      const modifiers = modifiersRaw ? modifiersRaw.split(/\s+/) : []
      const typeName = delegateMatch[2]
      const ns = nsStack.length > 0 ? nsStack.map(n => n.name).join('.') : null
      const parentChain = typeStack.map(t => t.name)
      const fullName = [ns, ...parentChain, typeName].filter(Boolean).join('.')
      const endLine = findBlockEndLine(lines, line.lineNumber)

      types.push({
        namespace: ns,
        typeName,
        fullName,
        kind: 'delegate',
        startLine: line.lineNumber,
        endLine,
        isPartial: false,
        modifiers,
        baseTypes: [],
        attributes: extractLeadingAttributes(lines, line.lineNumber),
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        realm: line.realm,
      })
    }
  }

  return types
}

const MODIFIERS_GROUP =
  '(?:(?:public|private|protected|internal|abstract|sealed|static|virtual|override|readonly|unsafe|new|async|extern|partial|required|volatile|const|fixed)\\s+)*'

const MEMBER_METHOD_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})(?:[A-Za-z_][\\w.<>\\[\\],?\\s]*?\\s+)([A-Za-z_][A-Za-z0-9_]*)(?:\\s*<[^>]+>)?\\s*\\(`,
)
const MEMBER_CTOR_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})([A-Za-z_][A-Za-z0-9_]*)\\s*\\(`,
)
const MEMBER_EVENT_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})event\\s+[A-Za-z_][\\w.<>\\[\\],?\\s]*?\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*[;{=]`,
)
const MEMBER_OPERATOR_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})(?:(?:implicit|explicit)\\s+)?operator\\s+([^\\s(]+)\\s*\\(`,
)
const MEMBER_INDEXER_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})[A-Za-z_][\\w.<>\\[\\],?\\s]*?\\s+this\\s*\\[`,
)
const MEMBER_PROP_OR_FIELD_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})([A-Za-z_][\\w.<>\\[\\],?\\s]*?)\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*(\\{|=>|=|;)`,
)
const MEMBER_ALLMAN_PROP_REGEX = new RegExp(
  `^\\s*(${MODIFIERS_GROUP})([A-Za-z_][\\w.<>\\[\\],?\\s]*?)\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*$`,
)
const ENUM_VALUE_REGEX = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?:=|,|$)/

const NON_MEMBER_KEYWORDS = new Set([
  'if',
  'for',
  'foreach',
  'while',
  'switch',
  'catch',
  'using',
  'lock',
  'return',
  'throw',
  'new',
  'else',
  'do',
  'try',
  'finally',
  'checked',
  'unchecked',
  'fixed',
  'where',
  'get',
  'set',
  'init',
  'add',
  'remove',
  'class',
  'struct',
  'interface',
  'enum',
  'record',
  'delegate',
  'namespace',
])

function parseModifiers(raw: string | undefined): string[] {
  if (!raw) return []
  return raw.trim().split(/\s+/).filter(Boolean)
}

function cleanSignature(text: string): string {
  return text.replace(/\s*\{[\s\S]*$/, '').replace(/\s+/g, ' ').trim()
}

export function extractCSharpMembers(
  lines: CSharpLineInfo[],
  typeStartLine: number,
  typeEndLine: number,
  typeName: string,
  typeKind: CSharpSymbolKind = 'class',
): CSharpMemberRecord[] {
  const members: CSharpMemberRecord[] = []
  const startIdx = Math.max(0, typeStartLine - 1)
  const endIdx = Math.min(lines.length, typeEndLine)
  const bodyDepth = lines[startIdx].braceDepthBefore + 1
  let enteredBody = false

  for (let i = startIdx; i < endIdx; i++) {
    const line = lines[i]
    if (line.directive !== null) continue

    if (!enteredBody) {
      if (line.braceDepthAfter >= bodyDepth) {
        enteredBody = true
      }
      continue
    }

    if (line.braceDepthBefore !== bodyDepth) continue

    const code = line.codeOnly
    const trimmed = code.trim()
    if (!trimmed || trimmed === '{' || trimmed === '}' || trimmed.startsWith('[')) {
      continue
    }

    if (typeKind === 'enum') {
      const enumMatch = code.match(ENUM_VALUE_REGEX)
      if (enumMatch && !NON_MEMBER_KEYWORDS.has(enumMatch[1])) {
        members.push({
          name: enumMatch[1],
          kind: 'enum-value',
          signature: line.text.trim().replace(/,\s*$/, ''),
          startLine: line.lineNumber,
          endLine: line.lineNumber,
          realm: line.realm,
          modifiers: [],
          docSummary: extractLeadingDocComment(lines, line.lineNumber),
          isStatic: true,
        })
      }
      continue
    }

    const opMatch = code.match(MEMBER_OPERATOR_REGEX)
    if (opMatch) {
      const modifiers = parseModifiers(opMatch[1])
      members.push({
        name: `operator ${opMatch[2]}`,
        kind: 'operator',
        signature: cleanSignature(line.text),
        startLine: line.lineNumber,
        endLine: findBlockEndLine(lines, line.lineNumber),
        realm: line.realm,
        modifiers,
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        isStatic: modifiers.includes('static'),
      })
      continue
    }

    const indexerMatch = code.match(MEMBER_INDEXER_REGEX)
    if (indexerMatch) {
      const modifiers = parseModifiers(indexerMatch[1])
      members.push({
        name: 'this[]',
        kind: 'indexer',
        signature: cleanSignature(line.text),
        startLine: line.lineNumber,
        endLine: findBlockEndLine(lines, line.lineNumber),
        realm: line.realm,
        modifiers,
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        isStatic: modifiers.includes('static'),
      })
      continue
    }

    const eventMatch = code.match(MEMBER_EVENT_REGEX)
    if (eventMatch) {
      const modifiers = parseModifiers(eventMatch[1])
      members.push({
        name: eventMatch[2],
        kind: 'event',
        signature: cleanSignature(line.text),
        startLine: line.lineNumber,
        endLine: findBlockEndLine(lines, line.lineNumber),
        realm: line.realm,
        modifiers,
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        isStatic: modifiers.includes('static'),
      })
      continue
    }

    const ctorMatch = code.match(MEMBER_CTOR_REGEX)
    if (ctorMatch && ctorMatch[2] === typeName) {
      const modifiers = parseModifiers(ctorMatch[1])
      members.push({
        name: typeName,
        kind: 'constructor',
        signature: cleanSignature(line.text),
        startLine: line.lineNumber,
        endLine: findBlockEndLine(lines, line.lineNumber),
        realm: line.realm,
        modifiers,
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        isStatic: modifiers.includes('static'),
      })
      continue
    }

    const methodMatch = code.match(MEMBER_METHOD_REGEX)
    if (methodMatch && !NON_MEMBER_KEYWORDS.has(methodMatch[2])) {
      const modifiers = parseModifiers(methodMatch[1])
      members.push({
        name: methodMatch[2],
        kind: 'method',
        signature: cleanSignature(line.text),
        startLine: line.lineNumber,
        endLine: findBlockEndLine(lines, line.lineNumber),
        realm: line.realm,
        modifiers,
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        isStatic: modifiers.includes('static'),
      })
      continue
    }

    const propFieldMatch = code.match(MEMBER_PROP_OR_FIELD_REGEX)
    if (
      propFieldMatch &&
      !NON_MEMBER_KEYWORDS.has(propFieldMatch[3]) &&
      !NON_MEMBER_KEYWORDS.has(propFieldMatch[2].trim())
    ) {
      const modifiers = parseModifiers(propFieldMatch[1])
      const name = propFieldMatch[3]
      const terminator = propFieldMatch[4]
      const kind: CSharpMemberKind =
        terminator === '{' || terminator === '=>' ? 'property' : 'field'
      const endLine =
        terminator === '{' ? findBlockEndLine(lines, line.lineNumber) : line.lineNumber
      members.push({
        name,
        kind,
        signature: cleanSignature(line.text),
        startLine: line.lineNumber,
        endLine,
        realm: line.realm,
        modifiers,
        docSummary: extractLeadingDocComment(lines, line.lineNumber),
        isStatic: modifiers.includes('static') || modifiers.includes('const'),
      })
      continue
    }

    // Allman-style property: `public float Temperature\n{\n    get; set;\n}` or `\n    => ...;`
    const allmanPropMatch = code.match(MEMBER_ALLMAN_PROP_REGEX)
    const allmanTypeNoGenerics = allmanPropMatch
      ? allmanPropMatch[2].replace(/<[^>]*>/g, '').trim()
      : ''
    if (
      allmanPropMatch &&
      !NON_MEMBER_KEYWORDS.has(allmanPropMatch[3]) &&
      !NON_MEMBER_KEYWORDS.has(allmanTypeNoGenerics) &&
      !allmanTypeNoGenerics.includes(' ')
    ) {
      let nextIdx = i + 1
      while (nextIdx < endIdx) {
        const nextLine = lines[nextIdx]
        if (nextLine.directive !== null || nextLine.codeOnly.trim() === '') {
          nextIdx += 1
          continue
        }
        break
      }
      const nextTrimmed = nextIdx < endIdx ? lines[nextIdx].codeOnly.trim() : ''
      if (nextTrimmed.startsWith('{') || nextTrimmed.startsWith('=>')) {
        const modifiers = parseModifiers(allmanPropMatch[1])
        members.push({
          name: allmanPropMatch[3],
          kind: 'property',
          signature: cleanSignature(line.text),
          startLine: line.lineNumber,
          endLine: findBlockEndLine(lines, line.lineNumber),
          realm: line.realm,
          modifiers,
          docSummary: extractLeadingDocComment(lines, line.lineNumber),
          isStatic: modifiers.includes('static') || modifiers.includes('const'),
        })
      }
    }
  }

  return members
}

/**
 * Summarizes a large C# block by keeping type headers, fields/properties, and method
 * signatures while collapsing deep method/accessor bodies.
 */
export function summarizeCSharpBlock(
  lines: string[],
  maxLines: number = 400,
  baseLineNumber: number = 1,
): { text: string; truncated: boolean } {
  if (lines.length <= maxLines) {
    return { text: lines.join('\n'), truncated: false }
  }

  const tokenized = tokenizeCSharpLines(lines.join('\n'))
  const baseDepth = tokenized[0]?.braceDepthBefore ?? 0
  const bodyDepth = baseDepth + 1
  const output: string[] = []
  let hiddenStart: number | null = null

  for (const line of tokenized) {
    const keepLine =
      line.directive !== null ||
      line.braceDepthBefore <= bodyDepth ||
      (line.braceDepthBefore === bodyDepth + 1 && line.braceDepthAfter <= bodyDepth && line.closeBraces > 0)

    if (keepLine) {
      if (hiddenStart !== null) {
        const hiddenEnd = baseLineNumber + line.lineNumber - 2
        output.push(`        // ... implementation hidden (Lines ${hiddenStart}-${hiddenEnd}) ...`)
        hiddenStart = null
      }
      output.push(line.text)
    } else if (hiddenStart === null) {
      hiddenStart = baseLineNumber + line.lineNumber - 1
    }
  }

  if (hiddenStart !== null) {
    const hiddenEnd = baseLineNumber + lines.length - 1
    output.push(`        // ... implementation hidden (Lines ${hiddenStart}-${hiddenEnd}) ...`)
  }

  return { text: output.join('\n'), truncated: true }
}
