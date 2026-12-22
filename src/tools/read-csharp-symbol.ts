import { existsSync, readFileSync } from 'node:fs'
import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import type { CSharpMemberRecord, CSharpSymbolKind, Realm, SandboxRootName } from '../types.ts'
import {
  extractCSharpMembers,
  summarizeCSharpBlock,
  tokenizeCSharpLines,
  type CSharpLineInfo,
} from '../utils/csharp-lexer.ts'
import { escapeLikePattern } from '../utils/fts.ts'
import { errorResponse, textResponse, type McpToolResponse } from '../utils/mcp-response.ts'
import type { MultiRootSandbox } from '../utils/path-sandbox.ts'
import { sanitizeText } from '../utils/sanitize.ts'

export const readCSharpSymbolInputSchema = z.object({
  type_name: z
    .string()
    .min(1)
    .describe('Short type name (e.g. "Character", "Reactor") or full name (e.g. "Barotrauma.Items.Components.Reactor").'),
  repo: z
    .enum(['barotrauma', 'luacs', 'basebaroplugin', 'all'])
    .default('all')
    .describe('Filter partials by repository.'),
  realm: z
    .enum(['shared', 'client', 'server', 'all'])
    .default('all')
    .describe('Filter partials by compilation realm.'),
  member_name: z
    .string()
    .optional()
    .describe('Optional member name (method, constructor, property, field, event, enum value) to extract across partials.'),
  include_patches: z
    .boolean()
    .default(true)
    .describe('Append matching Harmony patches and Lua hooks targeting this type/member.'),
  max_lines: z
    .number()
    .int()
    .min(1)
    .max(2000)
    .default(400)
    .describe('Maximum source lines to display across partials before summarizing bodies (default 400, max 2000).'),
})

export type ReadCSharpSymbolInput = z.infer<typeof readCSharpSymbolInputSchema>

interface CSharpPartialRow {
  id: number
  repo: string
  project: string
  side: string
  realm: string
  namespace: string | null
  typeName: string
  fullName: string
  kind: string
  filePath: string
  startLine: number
  endLine: number
  isPartial: number
  baseTypesJson: string
  attributesJson: string
  docSummary: string | null
  membersJson: string
}

interface HarmonyPatchRow {
  targetType: string
  targetMethod: string | null
  patchType: string
  patchClass: string
  patchMethod: string
  realm: string
  emitsHook: string | null
  filePath: string
  line: number
}

interface LuaHookRow {
  luaName: string
  eventInterface: string | null
  eventMethod: string | null
  targetType: string | null
  targetMethod: string | null
  realm: string
  sourceKind: string
  filePath: string
  line: number
}

function formatEmitsHook(raw: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (trimmed.length === 0) return null
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) {
        const items = parsed.map(String).filter(Boolean)
        return items.length > 0 ? items.join(', ') : null
      }
    } catch {
      // Fall back to raw string.
    }
  }
  return trimmed
}

function parseBaseTypes(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function expandStartWithDocsAndAttrs(
  tokenized: CSharpLineInfo[],
  memberStartLine: number,
  typeStartLine: number,
): number {
  let idx = memberStartLine - 2 // 0-based line immediately above memberStartLine
  const floorIdx = Math.max(0, typeStartLine - 1)
  let earliest = memberStartLine

  while (idx >= floorIdx) {
    const trimmed = tokenized[idx].text.trim()
    if (trimmed.startsWith('///') || trimmed.startsWith('[')) {
      earliest = idx + 1
      idx -= 1
      continue
    }
    if (trimmed === '' && earliest < memberStartLine) {
      break
    }
    if (trimmed === '') {
      idx -= 1
      continue
    }
    break
  }

  return earliest
}

function queryPartials(
  db: DatabaseSync,
  typeName: string,
  repo: 'barotrauma' | 'luacs' | 'basebaroplugin' | 'all',
  realm: 'shared' | 'client' | 'server' | 'all',
): CSharpPartialRow[] {
  const filters: string[] = []
  const filterParams: SQLInputValue[] = []
  if (repo !== 'all') {
    filters.push('repo = ?')
    filterParams.push(repo)
  }
  if (realm !== 'all') {
    filters.push('realm = ?')
    filterParams.push(realm)
  }
  const extraWhere = filters.length > 0 ? ` AND ${filters.join(' AND ')}` : ''
  const selectCols =
    'id, repo, project, side, realm, namespace, typeName, fullName, kind, filePath, startLine, endLine, isPartial, baseTypesJson, attributesJson, docSummary, membersJson'

  const exactSql = `SELECT ${selectCols} FROM csharp_symbols WHERE (LOWER(typeName) = LOWER(?) OR LOWER(fullName) = LOWER(?))${extraWhere} ORDER BY repo, project, realm, filePath, startLine`
  let rows = db.prepare(exactSql).all(typeName, typeName, ...filterParams) as unknown as CSharpPartialRow[]
  if (rows.length > 0) return rows

  const suffixSql = `SELECT ${selectCols} FROM csharp_symbols WHERE LOWER(fullName) LIKE LOWER(?) ESCAPE '\\'${extraWhere} ORDER BY repo, project, realm, filePath, startLine`
  rows = db
    .prepare(suffixSql)
    .all(`%.${escapeLikePattern(typeName)}`, ...filterParams) as unknown as CSharpPartialRow[]
  return rows
}

function queryTargetingPatches(
  db: DatabaseSync,
  typeNames: Set<string>,
  memberName?: string,
): HarmonyPatchRow[] {
  const conditions: string[] = []
  const params: SQLInputValue[] = []

  for (const name of typeNames) {
    conditions.push('LOWER(targetType) = LOWER(?)')
    params.push(name)
    conditions.push(`LOWER(targetType) LIKE LOWER(?) ESCAPE '\\'`)
    params.push(`%.${escapeLikePattern(name)}`)
  }
  if (conditions.length === 0) return []

  let sql = `SELECT targetType, targetMethod, patchType, patchClass, patchMethod, realm, emitsHook, filePath, line FROM harmony_patches WHERE (${conditions.join(' OR ')})`
  if (memberName) {
    sql += ` AND (targetMethod IS NULL OR LOWER(targetMethod) = LOWER(?) OR LOWER(targetMethod) LIKE LOWER(?) ESCAPE '\\')`
    params.push(memberName, `%${escapeLikePattern(memberName)}%`)
  }
  sql += ' ORDER BY targetType, targetMethod, patchType LIMIT 50'

  try {
    return db.prepare(sql).all(...params) as unknown as HarmonyPatchRow[]
  } catch {
    return []
  }
}

function queryTargetingHooks(
  db: DatabaseSync,
  typeNames: Set<string>,
  memberName?: string,
): LuaHookRow[] {
  const conditions: string[] = []
  const params: SQLInputValue[] = []

  for (const name of typeNames) {
    conditions.push('LOWER(targetType) = LOWER(?)')
    params.push(name)
    conditions.push(`LOWER(targetType) LIKE LOWER(?) ESCAPE '\\'`)
    params.push(`%.${escapeLikePattern(name)}`)
  }
  if (conditions.length === 0) return []

  let sql = `SELECT luaName, eventInterface, eventMethod, targetType, targetMethod, realm, sourceKind, filePath, line FROM lua_hooks WHERE (${conditions.join(' OR ')})`
  if (memberName) {
    sql += ` AND (targetMethod IS NULL OR LOWER(targetMethod) = LOWER(?) OR LOWER(targetMethod) LIKE LOWER(?) ESCAPE '\\')`
    params.push(memberName, `%${escapeLikePattern(memberName)}%`)
  }
  sql += ' ORDER BY luaName, realm LIMIT 50'

  try {
    return db.prepare(sql).all(...params) as unknown as LuaHookRow[]
  } catch {
    return []
  }
}

function numberLines(text: string, startLine: number): string {
  const lines = text.split(/\r?\n/)
  const width = String(startLine + lines.length).length
  return lines
    .map((line, idx) => {
      if (line.includes('// ... implementation hidden')) {
        return `${' '.repeat(width)}| ${line}`
      }
      return `${String(startLine + idx).padStart(width, ' ')}| ${line}`
    })
    .join('\n')
}

export function readCSharpSymbolImpl(
  db: DatabaseSync,
  sandbox: MultiRootSandbox,
  args: Partial<ReadCSharpSymbolInput> & { type_name: string },
): McpToolResponse {
  const typeName = args.type_name.trim()
  if (typeName.length === 0) {
    return errorResponse('type_name must be a non-empty string.')
  }

  const repo = args.repo ?? 'all'
  const realm = args.realm ?? 'all'
  const memberQuery = args.member_name?.trim() || undefined
  const includePatches = args.include_patches ?? true
  const maxLines = Math.min(2000, Math.max(1, args.max_lines ?? 400))

  const partials = queryPartials(db, typeName, repo, realm)
  if (partials.length === 0) {
    return textResponse(
      `No indexed C# type matched "${typeName}" (repo=${repo}, realm=${realm}).\n(Tip: Try search_csharp_symbols with query="${typeName}" to find partial or similar names.)`,
    )
  }

  const perPartialBudget = Math.max(1, Math.floor(maxLines / partials.length))
  const sections: string[] = []
  const targetNames = new Set<string>()
  let linesUsed = 0
  let memberHits = 0

  const sensitiveRoots = sandbox.listRoots().map(name => ({
    path: sandbox.getRoot(name) ?? undefined,
    label: `${name}:`,
  }))

  for (const row of partials) {
    targetNames.add(row.typeName)
    targetNames.add(row.fullName)

    const partialTag = row.isPartial ? ' partial' : ''
    const baseTypes = parseBaseTypes(row.baseTypesJson)
    const inherits = baseTypes.length > 0 ? ` : ${baseTypes.join(', ')}` : ''
    const header = `=== [${row.repo} / ${row.project} / ${row.realm}] ${row.filePath}:${row.startLine}-${row.endLine} (${row.kind}${partialTag} ${row.fullName}${inherits}) ===`

    let fullPath: string
    try {
      fullPath = sandbox.validateAndResolve(row.repo as SandboxRootName, row.filePath)
    } catch (error) {
      sections.push(
        `${header}\n[ERROR] ${sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots)}`,
      )
      continue
    }

    if (!existsSync(fullPath)) {
      sections.push(`${header}\n[ERROR] File not found on disk: ${row.repo}:${row.filePath}`)
      continue
    }

    let source: string
    try {
      source = readFileSync(fullPath, 'utf8')
    } catch (error) {
      sections.push(
        `${header}\n[ERROR] Could not read file: ${sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots)}`,
      )
      continue
    }

    const rawLines = source.split(/\r?\n/)
    const safeStart = Math.max(1, Math.min(row.startLine, rawLines.length))
    const safeEnd = Math.max(safeStart, Math.min(row.endLine, rawLines.length))
    const tokenized = tokenizeCSharpLines(source, row.realm as Realm)

    if (memberQuery) {
      let members: CSharpMemberRecord[] = extractCSharpMembers(
        tokenized,
        safeStart,
        safeEnd,
        row.typeName,
        row.kind as CSharpSymbolKind,
      )
      if (members.length === 0) {
        try {
          const parsed = JSON.parse(row.membersJson)
          if (Array.isArray(parsed)) members = parsed as CSharpMemberRecord[]
        } catch {
          // Ignore malformed JSON.
        }
      }

      const exactMatches = members.filter(m => m.name.toLowerCase() === memberQuery.toLowerCase())
      const matched =
        exactMatches.length > 0
          ? exactMatches
          : members.filter(m => m.name.toLowerCase().includes(memberQuery.toLowerCase()))

      if (matched.length === 0) {
        continue
      }

      const memberBlocks: string[] = []
      for (const m of matched) {
        memberHits += 1
        const mStart = expandStartWithDocsAndAttrs(tokenized, m.startLine, safeStart)
        const mEnd = Math.max(mStart, Math.min(m.endLine, rawLines.length))
        const slice = rawLines.slice(mStart - 1, mEnd)
        const remainingBudget = Math.max(1, maxLines - linesUsed)

        const body =
          slice.length > remainingBudget
            ? summarizeCSharpBlock(slice, remainingBudget, mStart)
            : { text: slice.join('\n'), truncated: false }

        const renderedLines = body.text.split(/\r?\n/)
        const capped =
          renderedLines.length > remainingBudget
            ? `${renderedLines.slice(0, remainingBudget).join('\n')}\n// [TRUNCATED] Member output capped at ${remainingBudget} lines (total ${slice.length} lines: ${mStart}-${mEnd}).`
            : body.text

        linesUsed += Math.min(renderedLines.length, remainingBudget)
        memberBlocks.push(
          `--- ${m.kind} ${m.name} (${m.realm}, lines ${mStart}-${mEnd}) ---\n${numberLines(capped, mStart)}`,
        )
      }

      sections.push(`${header}\n${memberBlocks.join('\n\n')}`)
      continue
    }

    const typeSlice = rawLines.slice(safeStart - 1, safeEnd)
    const remainingBudget = Math.max(1, maxLines - linesUsed)
    const partialBudget = Math.min(perPartialBudget, remainingBudget)

    if (typeSlice.length <= partialBudget) {
      linesUsed += typeSlice.length
      sections.push(`${header}\n${numberLines(typeSlice.join('\n'), safeStart)}`)
    } else {
      const summarized = summarizeCSharpBlock(typeSlice, partialBudget, safeStart)
      const sumLines = summarized.text.split(/\r?\n/)
      let finalText = summarized.text
      let note = ''
      if (sumLines.length > partialBudget) {
        finalText = sumLines.slice(0, partialBudget).join('\n')
        note = `\n[TRUNCATED] Summarized partial capped at ${partialBudget}/${sumLines.length} lines (source spans ${typeSlice.length} lines). Pass member_name or raise max_lines (up to 2000).`
      } else {
        note = `\n[SUMMARIZED] Collapsed method bodies from ${typeSlice.length} source lines. Pass member_name to inspect a full member body.`
      }
      linesUsed += Math.min(sumLines.length, partialBudget)
      sections.push(`${header}\n${finalText}${note}`)
    }
  }

  if (memberQuery && memberHits === 0) {
    sections.push(
      `No member matching "${memberQuery}" was found across ${partials.length} partial(s) of "${typeName}".\n(Tip: Call read_csharp_symbol without member_name to view member signatures, or use search_source.)`,
    )
  }

  const out: string[] = [
    `Found ${partials.length} partial declaration(s) for "${typeName}"${memberQuery ? ` (member filter: "${memberQuery}")` : ''}:`,
    '',
    ...sections,
  ]

  if (includePatches) {
    const patches = queryTargetingPatches(db, targetNames, memberQuery)
    const hooks = queryTargetingHooks(db, targetNames, memberQuery)

    if (patches.length > 0 || hooks.length > 0) {
      out.push('', '=== Targeting LuaCs Patches & Hooks ===')
      if (patches.length > 0) {
        out.push(`Harmony Patches (${patches.length}):`)
        for (const p of patches) {
          const emits = formatEmitsHook(p.emitsHook)
          out.push(
            `- [${p.patchType} / ${p.realm}] ${p.targetType}.${p.targetMethod ?? '*'} <- ${p.patchClass}.${p.patchMethod}${emits ? ` (emits: ${emits})` : ''} [${p.filePath}:${p.line}]`,
          )
        }
      }
      if (hooks.length > 0) {
        out.push(`Lua Hooks (${hooks.length}):`)
        for (const h of hooks) {
          const iface = h.eventInterface ? ` | ${h.eventInterface}.${h.eventMethod ?? ''}` : ''
          out.push(
            `- [${h.realm} / ${h.sourceKind}] ${h.luaName} -> ${h.targetType ?? '?'}.${h.targetMethod ?? '*'}${iface} [${h.filePath}:${h.line}]`,
          )
        }
      }
    }
  }

  return textResponse(out.join('\n'))
}

export function registerReadCSharpSymbolTool(
  server: McpServer,
  getDb: () => DatabaseSync,
  sandbox: MultiRootSandbox,
): void {
  server.registerTool(
    'read_csharp_symbol',
    {
      title: 'Read C# Symbol',
      description:
        'Read all matching partial declarations of a C# type (or a specific member) from disk, summarized cleanly with optional targeting Harmony patches and Lua hooks.',
      inputSchema: readCSharpSymbolInputSchema,
    },
    async args => {
      const r = readCSharpSymbolImpl(getDb(), sandbox, args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
