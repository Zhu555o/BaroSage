import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { buildFtsQuery, escapeLikePattern } from '../utils/fts.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const searchLuaBindingsInputSchema = z.object({
  query: z
    .string()
    .default('')
    .describe('Search query matching binding name, C# type, Harmony target, command name, or description.'),
  scope: z
    .enum(['globals', 'patches', 'commands', 'all'])
    .default('globals')
    .describe('Binding table(s) to search: globals, patches, commands, or all.'),
  category: z
    .string()
    .optional()
    .describe('Optional filter: lua_globals.kind, harmony_patches.patchType, or console_commands.repo.'),
  realm: z
    .enum(['shared', 'client', 'server', 'all'])
    .default('all')
    .describe('Filter by execution realm.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(25)
    .describe('Maximum results per section (default 25, max 100).'),
})

export type SearchLuaBindingsInput = z.infer<typeof searchLuaBindingsInputSchema>

interface LuaGlobalRow {
  id: number
  name: string
  kind: string
  targetCsType: string | null
  realm: string
  isRestricted: number
  description: string | null
  filePath: string
  line: number
}

interface HarmonyPatchRow {
  id: number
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

interface ConsoleCommandRow {
  id: number
  repo: string
  name: string
  realm: string
  usage: string | null
  help: string | null
  filePath: string
  line: number
}

interface LinkedCsSymbol {
  repo: string
  fullName: string
  kind: string
  filePath: string
  startLine: number
  endLine: number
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
      // Fall back to raw text.
    }
  }
  return trimmed
}

function crossLinkCsType(db: DatabaseSync, targetCsType: string | null): LinkedCsSymbol | null {
  if (!targetCsType) return null
  const clean = targetCsType.trim().replace(/<.*>$/, '')
  if (clean.length === 0) return null
  const shortName = clean.includes('.') ? clean.slice(clean.lastIndexOf('.') + 1) : clean
  try {
    const exact = db
      .prepare(
        'SELECT repo, fullName, kind, filePath, startLine, endLine FROM csharp_symbols WHERE LOWER(fullName) = LOWER(?) LIMIT 1',
      )
      .get(clean) as unknown as LinkedCsSymbol | undefined
    if (exact) return exact

    const byShort = db
      .prepare(
        'SELECT repo, fullName, kind, filePath, startLine, endLine FROM csharp_symbols WHERE LOWER(typeName) = LOWER(?) ORDER BY CASE WHEN repo = \'barotrauma\' THEN 0 ELSE 1 END LIMIT 1',
      )
      .get(shortName) as unknown as LinkedCsSymbol | undefined
    return byShort ?? null
  } catch {
    return null
  }
}

function searchGlobals(
  db: DatabaseSync,
  query: string,
  realm: string,
  category: string | undefined,
  limit: number,
): string {
  const buildFilters = (prefix: string): { clauses: string[]; params: SQLInputValue[] } => {
    const clauses: string[] = []
    const params: SQLInputValue[] = []
    if (realm !== 'all') {
      clauses.push(`${prefix}realm = ?`)
      params.push(realm)
    }
    if (category) {
      clauses.push(`LOWER(${prefix}kind) = LOWER(?)`)
      params.push(category)
    }
    return { clauses, params }
  }

  let rows: LuaGlobalRow[] = []
  let usedFallback = false
  if (query.length === 0) {
    const { clauses, params } = buildFilters('')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    rows = db
      .prepare(
        `SELECT id, name, kind, targetCsType, realm, isRestricted, description, filePath, line FROM lua_globals ${where} ORDER BY name, realm LIMIT ?`,
      )
      .all(...params, limit) as unknown as LuaGlobalRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilters('g.')
      clauses.unshift('lua_globals_fts MATCH ?')
      try {
        rows = db
          .prepare(
            `SELECT g.id, g.name, g.kind, g.targetCsType, g.realm, g.isRestricted, g.description, g.filePath, g.line FROM lua_globals g JOIN lua_globals_fts f ON g.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(lua_globals_fts), g.name LIMIT ?`,
          )
          .all(ftsQuery, ...params, limit) as unknown as LuaGlobalRow[]
      } catch {
        rows = []
      }
    }
    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilters('')
      clauses.unshift(
        `(name LIKE ? ESCAPE '\\' OR kind LIKE ? ESCAPE '\\' OR targetCsType LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')`,
      )
      rows = db
        .prepare(
          `SELECT id, name, kind, targetCsType, realm, isRestricted, description, filePath, line FROM lua_globals WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(name) = LOWER(?) THEN 0 ELSE 1 END, name LIMIT ?`,
        )
        .all(pattern, pattern, pattern, pattern, ...params, query, limit) as unknown as LuaGlobalRow[]
    }
  }

  if (rows.length === 0) {
    return 'Lua Globals (0 shown): none matched.'
  }

  const lines = [`Lua Globals (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`]
  for (const row of rows) {
    const restricted = row.isRestricted ? ' [restricted]' : ''
    const csLink = crossLinkCsType(db, row.targetCsType)
    const targetPart = row.targetCsType ? ` -> C# ${row.targetCsType}` : ''
    lines.push(`- [${row.realm} / ${row.kind}] ${row.name}${targetPart}${restricted} [${row.filePath}:${row.line}]`)
    if (csLink) {
      lines.push(`    csSymbol: ${csLink.kind} ${csLink.fullName} (${csLink.repo}:${csLink.filePath}:${csLink.startLine}-${csLink.endLine})`)
    }
    if (row.description) {
      lines.push(`    ${row.description}`)
    }
  }
  return lines.join('\n')
}

function searchPatches(
  db: DatabaseSync,
  query: string,
  realm: string,
  category: string | undefined,
  limit: number,
): string {
  const buildFilters = (prefix: string): { clauses: string[]; params: SQLInputValue[] } => {
    const clauses: string[] = []
    const params: SQLInputValue[] = []
    if (realm !== 'all') {
      clauses.push(`${prefix}realm = ?`)
      params.push(realm)
    }
    if (category) {
      clauses.push(`LOWER(${prefix}patchType) = LOWER(?)`)
      params.push(category)
    }
    return { clauses, params }
  }

  let rows: HarmonyPatchRow[] = []
  let usedFallback = false
  if (query.length === 0) {
    const { clauses, params } = buildFilters('')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    rows = db
      .prepare(
        `SELECT id, targetType, targetMethod, patchType, patchClass, patchMethod, realm, emitsHook, filePath, line FROM harmony_patches ${where} ORDER BY targetType, targetMethod, patchType LIMIT ?`,
      )
      .all(...params, limit) as unknown as HarmonyPatchRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilters('p.')
      clauses.unshift('harmony_patches_fts MATCH ?')
      try {
        rows = db
          .prepare(
            `SELECT p.id, p.targetType, p.targetMethod, p.patchType, p.patchClass, p.patchMethod, p.realm, p.emitsHook, p.filePath, p.line FROM harmony_patches p JOIN harmony_patches_fts f ON p.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(harmony_patches_fts), p.targetType LIMIT ?`,
          )
          .all(ftsQuery, ...params, limit) as unknown as HarmonyPatchRow[]
      } catch {
        rows = []
      }
    }
    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilters('')
      clauses.unshift(
        `(targetType LIKE ? ESCAPE '\\' OR targetMethod LIKE ? ESCAPE '\\' OR patchClass LIKE ? ESCAPE '\\' OR patchMethod LIKE ? ESCAPE '\\' OR emitsHook LIKE ? ESCAPE '\\')`,
      )
      rows = db
        .prepare(
          `SELECT id, targetType, targetMethod, patchType, patchClass, patchMethod, realm, emitsHook, filePath, line FROM harmony_patches WHERE ${clauses.join(' AND ')} ORDER BY targetType, targetMethod LIMIT ?`,
        )
        .all(pattern, pattern, pattern, pattern, pattern, ...params, limit) as unknown as HarmonyPatchRow[]
    }
  }

  if (rows.length === 0) {
    return 'Harmony Patches (0 shown): none matched.'
  }

  const lines = [`Harmony Patches (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`]
  for (const row of rows) {
    const emits = formatEmitsHook(row.emitsHook)
    lines.push(
      `- [${row.realm} / ${row.patchType}] ${row.targetType}.${row.targetMethod ?? '*'} <- ${row.patchClass}.${row.patchMethod}${emits ? ` (emits: ${emits})` : ''} [${row.filePath}:${row.line}]`,
    )
  }
  return lines.join('\n')
}

function searchCommands(
  db: DatabaseSync,
  query: string,
  realm: string,
  category: string | undefined,
  limit: number,
): string {
  const buildFilters = (prefix: string): { clauses: string[]; params: SQLInputValue[] } => {
    const clauses: string[] = []
    const params: SQLInputValue[] = []
    if (realm !== 'all') {
      clauses.push(`${prefix}realm = ?`)
      params.push(realm)
    }
    if (category) {
      clauses.push(`LOWER(${prefix}repo) = LOWER(?)`)
      params.push(category)
    }
    return { clauses, params }
  }

  let rows: ConsoleCommandRow[] = []
  let usedFallback = false
  if (query.length === 0) {
    const { clauses, params } = buildFilters('')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    rows = db
      .prepare(
        `SELECT id, repo, name, realm, usage, help, filePath, line FROM console_commands ${where} ORDER BY name, repo LIMIT ?`,
      )
      .all(...params, limit) as unknown as ConsoleCommandRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilters('c.')
      clauses.unshift('console_commands_fts MATCH ?')
      try {
        rows = db
          .prepare(
            `SELECT c.id, c.repo, c.name, c.realm, c.usage, c.help, c.filePath, c.line FROM console_commands c JOIN console_commands_fts f ON c.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(console_commands_fts), c.name LIMIT ?`,
          )
          .all(ftsQuery, ...params, limit) as unknown as ConsoleCommandRow[]
      } catch {
        rows = []
      }
    }
    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilters('')
      clauses.unshift(`(name LIKE ? ESCAPE '\\' OR usage LIKE ? ESCAPE '\\' OR help LIKE ? ESCAPE '\\')`)
      rows = db
        .prepare(
          `SELECT id, repo, name, realm, usage, help, filePath, line FROM console_commands WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(name) = LOWER(?) THEN 0 ELSE 1 END, name LIMIT ?`,
        )
        .all(pattern, pattern, pattern, ...params, query, limit) as unknown as ConsoleCommandRow[]
    }
  }

  if (rows.length === 0) {
    return 'Console Commands (0 shown): none matched.'
  }

  const lines = [`Console Commands (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`]
  for (const row of rows) {
    const usage = row.usage?.trim()
    const nameLower = row.name.trim().toLowerCase()
    let label = row.name
    if (usage && usage.length > 0 && usage.toLowerCase() !== nameLower) {
      label = usage.toLowerCase().startsWith(`${nameLower} `)
        ? usage
        : `${row.name} ${usage}`
    }
    lines.push(`- [${row.repo} / ${row.realm}] ${label} [${row.filePath}:${row.line}]`)
    if (row.help) {
      lines.push(`    ${row.help}`)
    }
  }
  return lines.join('\n')
}

export function searchLuaBindingsImpl(
  db: DatabaseSync,
  args: Partial<SearchLuaBindingsInput> = {},
): McpToolResponse {
  const query = (args.query ?? '').trim()
  const scope = args.scope ?? 'globals'
  const category = args.category?.trim() || undefined
  const realm = args.realm ?? 'all'
  const limit = Math.min(100, Math.max(1, args.limit ?? 25))

  const sections: string[] = []
  if (scope === 'globals' || scope === 'all') {
    sections.push(searchGlobals(db, query, realm, scope === 'all' ? undefined : category, limit))
  }
  if (scope === 'patches' || scope === 'all') {
    sections.push(searchPatches(db, query, realm, scope === 'all' ? undefined : category, limit))
  }
  if (scope === 'commands' || scope === 'all') {
    sections.push(searchCommands(db, query, realm, scope === 'all' ? undefined : category, limit))
  }

  return textResponse(sections.join('\n\n'))
}

export function registerSearchLuaBindingsTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'search_lua_bindings',
    {
      title: 'Search Lua Bindings',
      description:
        'Search LuaCs Lua globals (cross-linked to Barotrauma C# types), Harmony patches, and console commands.',
      inputSchema: searchLuaBindingsInputSchema,
    },
    async args => {
      const r = searchLuaBindingsImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
