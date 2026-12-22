import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type { BaroSageConfig } from '../config.ts'
import { withTransaction } from '../db/schema.ts'
import type { CSharpProjectSide, Realm, RepoName } from '../types.ts'
import {
  type CSharpLineInfo,
  extractCSharpMembers,
  extractCSharpTypes,
  type ExtractedCSharpType,
  tokenizeCSharpLines,
} from '../utils/csharp-lexer.ts'

export interface IndexCSharpResult {
  csharpSymbols: number
  xmlSerializeProps: number
  barotraumaCommands: number
}

interface ScanTarget {
  repo: RepoName
  repoRoot: string
  subDir: string
  project: string
  side: CSharpProjectSide
  defaultRealm: Realm
}

const SKIP_DIRS = new Set(['bin', 'obj', '.git', 'node_modules', '.vs', '.idea'])

function toPosixRelative(rootDir: string, fullPath: string): string {
  return relative(rootDir, fullPath).replaceAll('\\', '/')
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function collectCsFiles(dir: string): string[] {
  const files: string[] = []
  const stack: string[] = [dir]

  while (stack.length > 0) {
    const current = stack.pop()!
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name.toLowerCase())) continue
        stack.push(join(current, entry.name))
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.cs')) {
        files.push(join(current, entry.name))
      }
    }
  }

  files.sort((a, b) => a.localeCompare(b))
  return files
}

function findEnclosingType(
  types: ExtractedCSharpType[],
  lineNumber: number,
): ExtractedCSharpType | null {
  let best: ExtractedCSharpType | null = null
  let bestSpan = Number.POSITIVE_INFINITY

  for (const t of types) {
    if (lineNumber >= t.startLine && lineNumber <= t.endLine) {
      const span = t.endLine - t.startLine
      if (span < bestSpan) {
        best = t
        bestSpan = span
      }
    }
  }

  return best
}

/**
 * Extracts a paren-balanced argument list from raw source lines starting at the opening `(`.
 * Respects regular, verbatim (`@"..."`), interpolated (`$"..."`), and char literals plus comments.
 * When `stopAfterArgs` is specified, stops as soon as that many top-level arguments are captured
 * (useful for `new Command("name", "help", (...) => { long body })`).
 */
function readBalancedParenArgs(
  lines: CSharpLineInfo[],
  startLineIdx: number,
  openParenCol: number,
  maxLines: number = 16,
  stopAfterArgs?: number,
): { args: string[]; endLineIdx: number; endCol: number } | null {
  const endLimit = Math.min(lines.length, startLineIdx + maxLines)
  let depth = 0
  let started = false
  let inBlockComment = false
  let inString: { verbatim: boolean; rawQuotes: number } | null = null
  let inChar = false
  let current = ''
  const args: string[] = []

  for (let l = startLineIdx; l < endLimit; l++) {
    const text = lines[l].text
    let col = l === startLineIdx ? openParenCol : 0

    while (col < text.length) {
      const ch = text[col]
      const next = text[col + 1]

      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false
          col += 2
          continue
        }
        col += 1
        continue
      }

      if (inChar) {
        if (started) current += ch
        if (ch === '\\' && col + 1 < text.length) {
          if (started) current += text[col + 1]
          col += 2
          continue
        }
        if (ch === "'") inChar = false
        col += 1
        continue
      }

      if (inString !== null) {
        if (inString.rawQuotes > 0) {
          if (ch === '"') {
            let run = 0
            while (col + run < text.length && text[col + run] === '"') run += 1
            if (started) current += '"'.repeat(run)
            if (run >= inString.rawQuotes) inString = null
            col += run
            continue
          }
          if (started) current += ch
          col += 1
          continue
        }
        if (started) current += ch
        if (inString.verbatim) {
          if (ch === '"' && next === '"') {
            if (started) current += '"'
            col += 2
            continue
          }
          if (ch === '"') inString = null
        } else {
          if (ch === '\\' && col + 1 < text.length) {
            if (started) current += text[col + 1]
            col += 2
            continue
          }
          if (ch === '"') inString = null
        }
        col += 1
        continue
      }

      // Code mode
      if (ch === '/' && next === '/') {
        break
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true
        col += 2
        continue
      }
      if (ch === "'") {
        inChar = true
        if (started) current += ch
        col += 1
        continue
      }
      if (ch === '"' || (ch === '@' && next === '"') || (ch === '$' && next === '"') || ((ch === '$' && next === '@') || (ch === '@' && next === '$')) && text[col + 2] === '"') {
        let prefixLen = 0
        let verbatim = false
        if (ch === '@' && next === '"') {
          prefixLen = 1
          verbatim = true
        } else if (ch === '$' && next === '"') {
          prefixLen = 1
        } else if ((ch === '$' && next === '@') || (ch === '@' && next === '$')) {
          prefixLen = 2
          verbatim = true
        }
        if (started) current += text.slice(col, col + prefixLen)
        col += prefixLen

        let quoteRun = 0
        while (col + quoteRun < text.length && text[col + quoteRun] === '"') quoteRun += 1
        if (quoteRun >= 3) {
          if (started) current += '"'.repeat(quoteRun)
          inString = { verbatim: false, rawQuotes: quoteRun }
          col += quoteRun
        } else {
          if (started) current += '"'
          inString = { verbatim, rawQuotes: 0 }
          col += 1
        }
        continue
      }

      if (!started) {
        if (ch === '(') {
          started = true
          depth = 1
        }
        col += 1
        continue
      }

      if (ch === '(' || ch === '[' || ch === '{') {
        depth += 1
        current += ch
      } else if (ch === ')' || ch === ']' || ch === '}') {
        depth -= 1
        if (depth === 0 && ch === ')') {
          const trimmed = current.trim()
          if (trimmed.length > 0 || args.length > 0) {
            args.push(trimmed)
          }
          return { args, endLineIdx: l, endCol: col }
        }
        current += ch
      } else if (ch === ',' && depth === 1) {
        args.push(current.trim())
        current = ''
        if (stopAfterArgs !== undefined && args.length >= stopAfterArgs) {
          return { args, endLineIdx: l, endCol: col }
        }
      } else {
        current += ch
      }

      col += 1
    }

    if (started) {
      current += ' '
    }
  }

  return null
}

function unescapeCSharpString(raw: string): string {
  return raw.replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{1,4}|[\\'"nrt0abfv])/g, (_, seq: string) => {
    switch (seq) {
      case '\\':
        return '\\'
      case '"':
        return '"'
      case "'":
        return "'"
      case 'n':
        return '\n'
      case 'r':
        return '\r'
      case 't':
        return '\t'
      case '0':
        return '\0'
      default:
        if (seq.startsWith('u') || seq.startsWith('x')) {
          const code = Number.parseInt(seq.slice(1), 16)
          return Number.isFinite(code) ? String.fromCharCode(code) : seq
        }
        return seq
    }
  })
}

/**
 * Evaluates a C# string literal expression (including `@"..."`, `"a" + "b"`, `string.Empty`, `null`).
 * Returns `null` when the expression is not a recognizable string literal / null.
 */
function parseCSharpStringExpr(expr: string): string | null {
  const trimmed = expr.trim()
  if (!trimmed || trimmed === 'null') return null
  if (trimmed === 'string.Empty' || trimmed === 'String.Empty') return ''

  const parts: string[] = []
  let i = 0

  while (i < trimmed.length) {
    while (i < trimmed.length && /\s/.test(trimmed[i])) i += 1
    if (i >= trimmed.length) break

    let verbatim = false
    let ch = trimmed[i]
    let next = trimmed[i + 1]

    if ((ch === '$' && next === '@' && trimmed[i + 2] === '"') || (ch === '@' && next === '$' && trimmed[i + 2] === '"')) {
      verbatim = true
      i += 3
    } else if (ch === '@' && next === '"') {
      verbatim = true
      i += 2
    } else if (ch === '$' && next === '"') {
      i += 2
    } else if (ch === '"') {
      i += 1
    } else {
      return null
    }

    let seg = ''
    let closed = false
    while (i < trimmed.length) {
      const c = trimmed[i]
      if (verbatim) {
        if (c === '"' && trimmed[i + 1] === '"') {
          seg += '"'
          i += 2
          continue
        }
        if (c === '"') {
          closed = true
          i += 1
          break
        }
        seg += c
        i += 1
      } else {
        if (c === '\\' && i + 1 < trimmed.length) {
          seg += c + trimmed[i + 1]
          i += 2
          continue
        }
        if (c === '"') {
          closed = true
          i += 1
          break
        }
        seg += c
        i += 1
      }
    }

    if (!closed) return null
    parts.push(verbatim ? seg : unescapeCSharpString(seg))

    while (i < trimmed.length && /\s/.test(trimmed[i])) i += 1
    if (i < trimmed.length) {
      if (trimmed[i] === '+') {
        i += 1
        continue
      }
      return null
    }
  }

  return parts.join('')
}

function splitNamedArg(arg: string): { name: string | null; value: string } {
  const m = arg.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*([\s\S]+)$/)
  if (!m) return { name: null, value: arg }
  return { name: m[1], value: m[2].trim() }
}

const SERIALIZE_MEMBER_WITH_TERM_REGEX =
  /^\s*(?:(?:public|private|protected|internal|abstract|sealed|static|virtual|override|readonly|unsafe|new|required|volatile|const)\s+)*([A-Za-z_][\w.<>[\],?\s]*?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?:\{|=>|=|;)/

const SERIALIZE_ALLMAN_PROP_REGEX =
  /^\s*(?:(?:public|private|protected|internal|abstract|sealed|static|virtual|override|readonly|unsafe|new|required)\s+)*([A-Za-z_][\w.<>[\],?\s]*?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*$/

const NON_SERIALIZE_MEMBER_NAMES = new Set([
  'class',
  'struct',
  'interface',
  'enum',
  'record',
  'namespace',
  'get',
  'set',
  'init',
  'if',
  'for',
  'foreach',
  'while',
  'return',
])

function nextNonEmptyCodeLine(lines: CSharpLineInfo[], fromIdx: number): string {
  for (let i = fromIdx + 1; i < Math.min(lines.length, fromIdx + 5); i++) {
    if (lines[i].directive !== null) continue
    const t = lines[i].codeOnly.trim()
    if (t.length > 0) return t
  }
  return ''
}

function matchSerializedMemberOnLine(
  codeLine: string,
  lines: CSharpLineInfo[],
  lineIdx: number,
): { memberName: string; memberType: string } | null {
  const withTerm = codeLine.match(SERIALIZE_MEMBER_WITH_TERM_REGEX)
  if (withTerm && !NON_SERIALIZE_MEMBER_NAMES.has(withTerm[2])) {
    return {
      memberType: withTerm[1].replace(/\s+/g, ' ').trim(),
      memberName: withTerm[2],
    }
  }
  // Handle Allman-style property declarations where `{` or `=>` is on the next line.
  const allman = codeLine.match(SERIALIZE_ALLMAN_PROP_REGEX)
  if (allman && !NON_SERIALIZE_MEMBER_NAMES.has(allman[2])) {
    const nextTrimmed = nextNonEmptyCodeLine(lines, lineIdx)
    if (nextTrimmed.startsWith('{') || nextTrimmed.startsWith('=>')) {
      return {
        memberType: allman[1].replace(/\s+/g, ' ').trim(),
        memberName: allman[2],
      }
    }
  }
  return null
}

function findSerializedMember(
  lines: CSharpLineInfo[],
  attrEndLineIdx: number,
  attrEndCol: number,
): { memberName: string; memberType: string | null; line: number; realm: Realm } | null {
  // Handle inline attribute + declaration on the same line, e.g. `[Serialize(...)] public float Foo { get; set; }`
  const sameLineRest = lines[attrEndLineIdx].codeOnly.slice(attrEndCol + 1)
  const closeBracketIdx = sameLineRest.indexOf(']')
  if (closeBracketIdx !== -1) {
    const afterAttr = sameLineRest.slice(closeBracketIdx + 1).trim()
    if (afterAttr.length > 0 && !afterAttr.startsWith('[')) {
      const m = matchSerializedMemberOnLine(afterAttr, lines, attrEndLineIdx)
      if (m) {
        return {
          memberType: m.memberType,
          memberName: m.memberName,
          line: lines[attrEndLineIdx].lineNumber,
          realm: lines[attrEndLineIdx].realm,
        }
      }
    }
  }

  const limit = Math.min(lines.length, attrEndLineIdx + 18)
  for (let i = attrEndLineIdx + 1; i < limit; i++) {
    const line = lines[i]
    if (line.directive !== null) continue
    const trimmed = line.codeOnly.trim()
    if (!trimmed || trimmed.startsWith('[')) continue
    // Skip continuation lines of multi-line attributes such as `Editable(...)` or closing `]`
    if (trimmed === ']' || trimmed.endsWith(']')) {
      const after = trimmed.slice(trimmed.lastIndexOf(']') + 1).trim()
      if (!after) continue
    }
    const m = matchSerializedMemberOnLine(line.codeOnly, lines, i)
    if (m) {
      return {
        memberType: m.memberType,
        memberName: m.memberName,
        line: line.lineNumber,
        realm: line.realm,
      }
    }
    // Abort rather than drifting onto an unrelated field below if we hit a brace or semicolon.
    if (trimmed === '{' || trimmed === '}' || trimmed.includes(';')) {
      return null
    }
  }

  return null
}

function isAttributeSerializeCall(codeLine: string, matchIndex: number): boolean {
  // Scan backward ignoring whitespace: must be preceded by `[` or `,` (not `.` or `new ` or identifier).
  for (let i = matchIndex - 1; i >= 0; i--) {
    const ch = codeLine[i]
    if (ch === ' ' || ch === '\t') continue
    if (ch === '[' || ch === ',') return true
    return false
  }
  // Start of continuation line inside a `[...]` block (rare) — reject unless bracket is present.
  return false
}

function extractSerializeProps(
  lines: CSharpLineInfo[],
  types: ExtractedCSharpType[],
  repo: RepoName,
  relPath: string,
): Array<{
  repo: RepoName
  ownerType: string
  ownerFullName: string | null
  memberName: string
  memberType: string | null
  xmlName: string
  defaultValue: string | null
  isSaveable: number
  description: string | null
  filePath: string
  line: number
  realm: Realm
}> {
  const results: Array<{
    repo: RepoName
    ownerType: string
    ownerFullName: string | null
    memberName: string
    memberType: string | null
    xmlName: string
    defaultValue: string | null
    isSaveable: number
    description: string | null
    filePath: string
    line: number
    realm: Realm
  }> = []

  const attrRegex = /\bSerialize\s*\(/g

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.directive !== null) continue
    if (!line.codeOnly.includes('Serialize')) continue

    attrRegex.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = attrRegex.exec(line.codeOnly)) !== null) {
      if (!isAttributeSerializeCall(line.codeOnly, match.index)) continue

      const openParenCol = match.index + match[0].length - 1
      const parsed = readBalancedParenArgs(lines, i, openParenCol, 14)
      if (!parsed || parsed.args.length === 0) continue

      let defaultValueRaw: string | null = null
      let isSaveableRaw: string | null = null
      let descriptionRaw: string | null = null
      let positionalIdx = 0

      for (const rawArg of parsed.args) {
        if (!rawArg) continue
        const { name, value } = splitNamedArg(rawArg)
        if (name) {
          const lower = name.toLowerCase()
          if (lower === 'defaultvalue') defaultValueRaw = value
          else if (lower === 'issaveable') isSaveableRaw = value
          else if (lower === 'description') descriptionRaw = value
        } else {
          if (positionalIdx === 0) defaultValueRaw = value
          else if (positionalIdx === 1) isSaveableRaw = value
          else if (positionalIdx === 2) descriptionRaw = value
          positionalIdx += 1
        }
      }

      const member = findSerializedMember(lines, parsed.endLineIdx, parsed.endCol)
      if (!member) continue

      const enclosing = findEnclosingType(types, member.line)
      const ownerType = enclosing?.typeName ?? 'Unknown'
      const ownerFullName = enclosing?.fullName ?? null

      const parsedDesc =
        descriptionRaw !== null
          ? parseCSharpStringExpr(descriptionRaw) ?? descriptionRaw.replace(/\s+/g, ' ').trim()
          : null
      const description = parsedDesc && parsedDesc.length > 0 ? parsedDesc : null

      const defaultValue =
        defaultValueRaw !== null
          ? defaultValueRaw.replace(/\s+/g, ' ').trim()
          : null
      const isSaveable =
        isSaveableRaw !== null &&
        (/\bYes\b/.test(isSaveableRaw) || /^true$/i.test(isSaveableRaw.trim()))
          ? 1
          : 0

      results.push({
        repo,
        ownerType,
        ownerFullName,
        memberName: member.memberName,
        memberType: member.memberType,
        xmlName: member.memberName.toLowerCase(),
        defaultValue,
        isSaveable,
        description,
        filePath: relPath,
        line: member.line,
        realm: member.realm,
      })
    }
  }

  return results
}

function splitUsageAndHelp(
  rawHelp: string | null,
): { usage: string | null; help: string | null } {
  if (!rawHelp) return { usage: null, help: null }
  const normalized = rawHelp.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim()
  if (!normalized) return { usage: null, help: null }

  const colonIdx = normalized.indexOf(':')
  if (colonIdx > 0 && colonIdx <= 220) {
    const prefix = normalized.slice(0, colonIdx).trim()
    const rest = normalized.slice(colonIdx + 1).trim()
    if (rest.length > 0 && !prefix.includes('. ')) {
      return { usage: prefix, help: rest }
    }
  }

  return { usage: null, help: normalized }
}

function extractBarotraumaCommands(
  lines: CSharpLineInfo[],
  relPath: string,
): Array<{
  repo: RepoName
  name: string
  realm: Realm
  usage: string | null
  help: string | null
  filePath: string
  line: number
}> {
  const results: Array<{
    repo: RepoName
    name: string
    realm: Realm
    usage: string | null
    help: string | null
    filePath: string
    line: number
  }> = []

  const cmdRegex = /\bnew\s+(?:DebugConsole\.)?Command\s*\(/g

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.directive !== null) continue
    if (!line.codeOnly.includes('Command')) continue

    cmdRegex.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = cmdRegex.exec(line.codeOnly)) !== null) {
      const openParenCol = match.index + match[0].length - 1
      const parsed = readBalancedParenArgs(lines, i, openParenCol, 12, 2)
      if (!parsed || parsed.args.length === 0) continue

      const nameExpr = splitNamedArg(parsed.args[0]).value
      const name = parseCSharpStringExpr(nameExpr)
      if (!name || name.trim().length === 0) continue

      let helpExpr: string | null = null
      if (parsed.args.length >= 2) {
        const arg1 = splitNamedArg(parsed.args[1])
        if (!arg1.name || arg1.name.toLowerCase() === 'help') {
          helpExpr = arg1.value
        }
      }
      const rawHelp = helpExpr !== null ? parseCSharpStringExpr(helpExpr) : null
      const { usage, help } = splitUsageAndHelp(rawHelp)

      results.push({
        repo: 'barotrauma',
        name: name.trim(),
        realm: line.realm,
        usage,
        help,
        filePath: relPath,
        line: line.lineNumber,
      })
    }
  }

  return results
}

function buildScanTargets(config: BaroSageConfig): ScanTarget[] {
  const targets: ScanTarget[] = []

  if (existsSync(config.barotraumaRepoDir)) {
    targets.push(
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'Barotrauma/BarotraumaShared/SharedSource',
        project: 'BarotraumaShared',
        side: 'shared',
        defaultRealm: 'shared',
      },
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'Barotrauma/BarotraumaClient/ClientSource',
        project: 'BarotraumaClient',
        side: 'client',
        defaultRealm: 'client',
      },
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'Barotrauma/BarotraumaServer/ServerSource',
        project: 'BarotraumaServer',
        side: 'server',
        defaultRealm: 'server',
      },
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'DLC/Home & Harbor/SharedSource',
        project: 'HomeAndHarborShared',
        side: 'dlc-shared',
        defaultRealm: 'shared',
      },
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'DLC/Home & Harbor/ClientSource',
        project: 'HomeAndHarborClient',
        side: 'dlc-client',
        defaultRealm: 'client',
      },
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'DLC/Home & Harbor/ServerSource',
        project: 'HomeAndHarborServer',
        side: 'dlc-server',
        defaultRealm: 'server',
      },
      {
        repo: 'barotrauma',
        repoRoot: config.barotraumaRepoDir,
        subDir: 'Libraries/BarotraumaLibs/BarotraumaCore',
        project: 'BarotraumaCore',
        side: 'corelib',
        defaultRealm: 'shared',
      },
    )
  } else {
    console.warn(`[index-csharp] Warning: Barotrauma repo not found at ${config.barotraumaRepoDir}`)
  }

  if (existsSync(config.luacsRepoDir)) {
    targets.push(
      {
        repo: 'luacs',
        repoRoot: config.luacsRepoDir,
        subDir: 'SharedProject/SharedSource',
        project: 'LuaCsShared',
        side: 'shared',
        defaultRealm: 'shared',
      },
      {
        repo: 'luacs',
        repoRoot: config.luacsRepoDir,
        subDir: 'ClientProject/ClientSource',
        project: 'LuaCsClient',
        side: 'client',
        defaultRealm: 'client',
      },
      {
        repo: 'luacs',
        repoRoot: config.luacsRepoDir,
        subDir: 'ServerProject/ServerSource',
        project: 'LuaCsServer',
        side: 'server',
        defaultRealm: 'server',
      },
      {
        repo: 'luacs',
        repoRoot: config.luacsRepoDir,
        subDir: 'PluginToolbox',
        project: 'PluginToolbox',
        side: 'plugin-toolbox',
        defaultRealm: 'shared',
      },
    )
  } else {
    console.warn(`[index-csharp] Warning: LuaCs repo not found at ${config.luacsRepoDir}`)
  }

  if (existsSync(config.baseBaroPluginRepoDir)) {
    targets.push(
      {
        repo: 'basebaroplugin',
        repoRoot: config.baseBaroPluginRepoDir,
        subDir: 'SharedProject/SharedSource',
        project: 'BasePluginShared',
        side: 'BasePluginShared',
        defaultRealm: 'shared',
      },
      {
        repo: 'basebaroplugin',
        repoRoot: config.baseBaroPluginRepoDir,
        subDir: 'ClientProject/ClientSource',
        project: 'BasePluginClient',
        side: 'BasePluginClient',
        defaultRealm: 'client',
      },
      {
        repo: 'basebaroplugin',
        repoRoot: config.baseBaroPluginRepoDir,
        subDir: 'ServerProject/ServerSource',
        project: 'BasePluginServer',
        side: 'BasePluginServer',
        defaultRealm: 'server',
      },
      {
        repo: 'basebaroplugin',
        repoRoot: config.baseBaroPluginRepoDir,
        subDir: 'PluginToolbox',
        project: 'BasePluginToolbox',
        side: 'BasePluginToolbox',
        defaultRealm: 'shared',
      },
    )
  } else {
    console.warn(`[index-csharp] Warning: BaseBaroPlugin repo not found at ${config.baseBaroPluginRepoDir}`)
  }

  return targets
}

export async function indexCSharp(
  db: DatabaseSync,
  config: BaroSageConfig,
): Promise<IndexCSharpResult> {
  const targets = buildScanTargets(config)

  let csharpSymbols = 0
  let xmlSerializeProps = 0
  let barotraumaCommands = 0

  const insertSymbol = db.prepare(`
    INSERT OR IGNORE INTO csharp_symbols (
      repo, project, side, realm, namespace, typeName, fullName, kind,
      filePath, startLine, endLine, isPartial, baseTypesJson, attributesJson,
      docSummary, membersJson, memberNamesText
    ) VALUES (
      $repo, $project, $side, $realm, $namespace, $typeName, $fullName, $kind,
      $filePath, $startLine, $endLine, $isPartial, $baseTypesJson, $attributesJson,
      $docSummary, $membersJson, $memberNamesText
    )
  `)

  const insertSerialize = db.prepare(`
    INSERT INTO xml_serialize_props (
      repo, ownerType, ownerFullName, memberName, memberType, xmlName,
      defaultValue, isSaveable, description, filePath, line, realm
    ) VALUES (
      $repo, $ownerType, $ownerFullName, $memberName, $memberType, $xmlName,
      $defaultValue, $isSaveable, $description, $filePath, $line, $realm
    )
  `)

  const insertCommand = db.prepare(`
    INSERT INTO console_commands (
      repo, name, realm, usage, help, filePath, line
    ) VALUES (
      $repo, $name, $realm, $usage, $help, $filePath, $line
    )
  `)

  withTransaction(db, () => {
    for (const target of targets) {
      const scanDir = join(target.repoRoot, target.subDir)
      if (!existsSync(scanDir)) {
        continue
      }

      const files = collectCsFiles(scanDir)
      for (const fullPath of files) {
        let source: string
        try {
          source = stripBom(readFileSync(fullPath, 'utf8'))
        } catch (err) {
          console.warn(`[index-csharp] Skipping unreadable file ${fullPath}: ${String(err)}`)
          continue
        }

        const relPath = toPosixRelative(target.repoRoot, fullPath)
        const lines = tokenizeCSharpLines(source, target.defaultRealm)
        const types = extractCSharpTypes(source, target.defaultRealm)

        for (const t of types) {
          const members = extractCSharpMembers(
            lines,
            t.startLine,
            t.endLine,
            t.typeName,
            t.kind,
          )
          const uniqueMemberNames = Array.from(new Set(members.map(m => m.name)))
          const res = insertSymbol.run({
            $repo: target.repo,
            $project: target.project,
            $side: target.side,
            $realm: t.realm,
            $namespace: t.namespace,
            $typeName: t.typeName,
            $fullName: t.fullName,
            $kind: t.kind,
            $filePath: relPath,
            $startLine: t.startLine,
            $endLine: t.endLine,
            $isPartial: t.isPartial ? 1 : 0,
            $baseTypesJson: JSON.stringify(t.baseTypes),
            $attributesJson: JSON.stringify(t.attributes),
            $docSummary: t.docSummary,
            $membersJson: JSON.stringify(members),
            $memberNamesText: uniqueMemberNames.join(' '),
          })
          csharpSymbols += Number(res.changes)
        }

        if (source.includes('Serialize')) {
          const props = extractSerializeProps(lines, types, target.repo, relPath)
          for (const prop of props) {
            insertSerialize.run({
              $repo: prop.repo,
              $ownerType: prop.ownerType,
              $ownerFullName: prop.ownerFullName,
              $memberName: prop.memberName,
              $memberType: prop.memberType,
              $xmlName: prop.xmlName,
              $defaultValue: prop.defaultValue,
              $isSaveable: prop.isSaveable,
              $description: prop.description,
              $filePath: prop.filePath,
              $line: prop.line,
              $realm: prop.realm,
            })
            xmlSerializeProps += 1
          }
        }

        if (target.repo === 'barotrauma' && source.includes('Command(')) {
          const commands = extractBarotraumaCommands(lines, relPath)
          for (const cmd of commands) {
            insertCommand.run({
              $repo: cmd.repo,
              $name: cmd.name,
              $realm: cmd.realm,
              $usage: cmd.usage,
              $help: cmd.help,
              $filePath: cmd.filePath,
              $line: cmd.line,
            })
            barotraumaCommands += 1
          }
        }
      }
    }
  })

  return {
    csharpSymbols,
    xmlSerializeProps,
    barotraumaCommands,
  }
}
