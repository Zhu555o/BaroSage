import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { buildFtsQuery, escapeLikePattern } from '../utils/fts.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const searchLuaHooksInputSchema = z.object({
  query: z
    .string()
    .default('')
    .describe('Search query matching Lua hook name, IEvent interface/method, Harmony target type/method, or doc summary.'),
  realm: z
    .enum(['shared', 'client', 'server', 'all'])
    .default('all')
    .describe('Filter by execution realm.'),
  source_kind: z
    .string()
    .optional()
    .describe('Optional source kind filter (e.g. alias, harmony-event, lua-patch, direct-call, xml-hook, unregistered_event, default_hook_lua, xml_statuseffect_hook).'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(25)
    .describe('Maximum results to return (default 25, max 100).'),
})

export type SearchLuaHooksInput = z.infer<typeof searchLuaHooksInputSchema>

interface LuaHookRow {
  id: number
  luaName: string
  eventInterface: string | null
  eventMethod: string | null
  targetType: string | null
  targetMethod: string | null
  realm: string
  returnBehavior: string | null
  signature: string | null
  docSummary: string | null
  sourceKind: string
  filePath: string
  line: number
}

const SOURCE_KIND_ALIASES: Record<string, string[]> = {
  alias: ['alias'],
  'harmony-event': ['harmony-event', 'harmony_event'],
  'lua-patch': ['lua-patch', 'lua_patch', 'default_hook_lua'],
  'direct-call': ['direct-call', 'direct_call'],
  'xml-hook': ['xml-hook', 'xml_hook', 'xml_statuseffect_hook'],
  'unregistered-event': ['unregistered-event', 'unregistered_event'],
  'default-hook-lua': ['lua-patch', 'default_hook_lua'],
  'xml-statuseffect-hook': ['xml-hook', 'xml_statuseffect_hook'],
}

function expandSourceKind(raw: string): string[] {
  const normalized = raw.trim().toLowerCase().replaceAll('_', '-')
  return SOURCE_KIND_ALIASES[normalized] ?? [raw.trim().toLowerCase(), normalized, normalized.replaceAll('-', '_')]
}

function buildFilterClauses(
  args: Partial<SearchLuaHooksInput>,
  prefix: string,
): { clauses: string[]; params: SQLInputValue[] } {
  const clauses: string[] = []
  const params: SQLInputValue[] = []

  if (args.realm && args.realm !== 'all') {
    clauses.push(`${prefix}realm = ?`)
    params.push(args.realm)
  }
  if (args.source_kind && args.source_kind.trim().length > 0) {
    const candidates = Array.from(new Set(expandSourceKind(args.source_kind)))
    const placeholders = candidates.map(() => 'LOWER(?)').join(', ')
    clauses.push(`LOWER(${prefix}sourceKind) IN (${placeholders})`)
    params.push(...candidates)
  }

  return { clauses, params }
}

function formatHookRow(row: LuaHookRow): string {
  const lines = [`- [${row.realm} / ${row.sourceKind}] ${row.luaName}  [${row.filePath}:${row.line}]`]
  if (row.eventInterface || row.eventMethod) {
    lines.push(`    event: ${row.eventInterface ?? '?'}${row.eventMethod ? `.${row.eventMethod}` : ''}`)
  }
  if (row.signature) {
    lines.push(`    signature: ${row.signature}`)
  }
  if (row.returnBehavior) {
    lines.push(`    returns/cancel: ${row.returnBehavior}`)
  }
  if (row.targetType || row.targetMethod) {
    lines.push(`    harmonyTarget: ${row.targetType ?? '?'}.${row.targetMethod ?? '*'}`)
  }
  if (row.docSummary) {
    lines.push(`    doc: ${row.docSummary}`)
  }
  return lines.join('\n')
}

export function searchLuaHooksImpl(
  db: DatabaseSync,
  args: Partial<SearchLuaHooksInput> = {},
): McpToolResponse {
  const query = (args.query ?? '').trim()
  const limit = Math.min(100, Math.max(1, args.limit ?? 25))
  let rows: LuaHookRow[] = []
  let usedFallback = false

  if (query.length === 0) {
    const { clauses, params } = buildFilterClauses(args, '')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    const sql = `SELECT id, luaName, eventInterface, eventMethod, targetType, targetMethod, realm, returnBehavior, signature, docSummary, sourceKind, filePath, line FROM lua_hooks ${where} ORDER BY luaName, realm LIMIT ?`
    rows = db.prepare(sql).all(...params, limit) as unknown as LuaHookRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilterClauses(args, 'h.')
      clauses.unshift('lua_hooks_fts MATCH ?')
      const sql = `SELECT h.id, h.luaName, h.eventInterface, h.eventMethod, h.targetType, h.targetMethod, h.realm, h.returnBehavior, h.signature, h.docSummary, h.sourceKind, h.filePath, h.line FROM lua_hooks h JOIN lua_hooks_fts f ON h.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(lua_hooks_fts), h.luaName LIMIT ?`
      try {
        rows = db.prepare(sql).all(ftsQuery, ...params, limit) as unknown as LuaHookRow[]
      } catch {
        rows = []
      }
    }

    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilterClauses(args, '')
      clauses.unshift(
        `(luaName LIKE ? ESCAPE '\\' OR eventInterface LIKE ? ESCAPE '\\' OR eventMethod LIKE ? ESCAPE '\\' OR targetType LIKE ? ESCAPE '\\' OR targetMethod LIKE ? ESCAPE '\\' OR docSummary LIKE ? ESCAPE '\\')`,
      )
      const sql = `SELECT id, luaName, eventInterface, eventMethod, targetType, targetMethod, realm, returnBehavior, signature, docSummary, sourceKind, filePath, line FROM lua_hooks WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(luaName) = LOWER(?) THEN 0 ELSE 1 END, luaName LIMIT ?`
      rows = db
        .prepare(sql)
        .all(pattern, pattern, pattern, pattern, pattern, pattern, ...params, query, limit) as unknown as LuaHookRow[]
    }
  }

  if (rows.length === 0) {
    return textResponse(
      `No Lua hooks found matching "${query || '(filters)'}".\n(Tip: Try a shorter term or search_lua_bindings with scope="patches".)`,
    )
  }

  const header = `Lua Hooks (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`
  return textResponse([header, ...rows.map(formatHookRow)].join('\n'))
}

export function registerSearchLuaHooksTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'search_lua_hooks',
    {
      title: 'Search Lua Hooks',
      description:
        'Full-text search across indexed LuaCs hooks/events with C# IEvent signatures, return/cancel docs, and Harmony targets.',
      inputSchema: searchLuaHooksInputSchema,
    },
    async args => {
      const r = searchLuaHooksImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
