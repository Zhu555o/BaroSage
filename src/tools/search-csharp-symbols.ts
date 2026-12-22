import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { buildFtsQuery, escapeLikePattern } from '../utils/fts.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const searchCSharpSymbolsInputSchema = z.object({
  query: z
    .string()
    .default('')
    .describe('Search query matching type name, full name, namespace, doc summary, base types, or member names.'),
  repo: z
    .enum(['barotrauma', 'luacs', 'basebaroplugin', 'all'])
    .default('all')
    .describe('Filter by source repository.'),
  realm: z
    .enum(['shared', 'client', 'server', 'all'])
    .default('all')
    .describe('Filter by compilation realm.'),
  kind: z
    .string()
    .optional()
    .describe('Filter by symbol kind (class, struct, interface, enum, record, record struct, record class, delegate).'),
  namespace: z
    .string()
    .optional()
    .describe('Filter by namespace substring (case-insensitive).'),
  base_type: z
    .string()
    .optional()
    .describe('Filter by inherited base class or implemented interface name.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(25)
    .describe('Maximum results to return (default 25, max 100).'),
})

export type SearchCSharpSymbolsInput = z.infer<typeof searchCSharpSymbolsInputSchema>

interface CSharpSymbolRow {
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
  docSummary: string | null
  membersJson: string
}

function safeParseArray(json: string): unknown[] {
  try {
    const parsed = JSON.parse(json)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function buildFilterClauses(
  args: Partial<SearchCSharpSymbolsInput>,
  prefix: string,
): { clauses: string[]; params: SQLInputValue[] } {
  const clauses: string[] = []
  const params: SQLInputValue[] = []

  if (args.repo && args.repo !== 'all') {
    clauses.push(`${prefix}repo = ?`)
    params.push(args.repo)
  }
  if (args.realm && args.realm !== 'all') {
    clauses.push(`${prefix}realm = ?`)
    params.push(args.realm)
  }
  if (args.kind && args.kind.trim().length > 0) {
    clauses.push(`LOWER(${prefix}kind) = LOWER(?)`)
    params.push(args.kind.trim())
  }
  if (args.namespace && args.namespace.trim().length > 0) {
    clauses.push(`${prefix}namespace LIKE ? ESCAPE '\\'`)
    params.push(`%${escapeLikePattern(args.namespace.trim())}%`)
  }
  if (args.base_type && args.base_type.trim().length > 0) {
    clauses.push(`${prefix}baseTypesJson LIKE ? ESCAPE '\\'`)
    params.push(`%${escapeLikePattern(args.base_type.trim())}%`)
  }

  return { clauses, params }
}

function formatSymbolRow(row: CSharpSymbolRow): string {
  const baseTypes = safeParseArray(row.baseTypesJson).filter((v): v is string => typeof v === 'string')
  const members = safeParseArray(row.membersJson)
  const partialTag = row.isPartial ? ' (partial)' : ''
  const inherits = baseTypes.length > 0 ? ` : ${baseTypes.join(', ')}` : ''
  const doc = row.docSummary ? `\n    ${row.docSummary}` : ''
  return `- [${row.repo} / ${row.project} / ${row.realm}] ${row.kind}${partialTag} ${row.fullName}${inherits}\n    ${row.filePath}:${row.startLine}-${row.endLine} (${members.length} members)${doc}`
}

export function searchCSharpSymbolsImpl(
  db: DatabaseSync,
  args: Partial<SearchCSharpSymbolsInput> = {},
): McpToolResponse {
  const query = (args.query ?? '').trim()
  const limit = Math.min(100, Math.max(1, args.limit ?? 25))
  let rows: CSharpSymbolRow[] = []
  let usedFallback = false

  if (query.length === 0) {
    const { clauses, params } = buildFilterClauses(args, '')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    const sql = `SELECT id, repo, project, side, realm, namespace, typeName, fullName, kind, filePath, startLine, endLine, isPartial, baseTypesJson, docSummary, membersJson FROM csharp_symbols ${where} ORDER BY typeName, fullName LIMIT ?`
    rows = db.prepare(sql).all(...params, limit) as unknown as CSharpSymbolRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilterClauses(args, 's.')
      clauses.unshift('csharp_symbols_fts MATCH ?')
      const sql = `SELECT s.id, s.repo, s.project, s.side, s.realm, s.namespace, s.typeName, s.fullName, s.kind, s.filePath, s.startLine, s.endLine, s.isPartial, s.baseTypesJson, s.docSummary, s.membersJson FROM csharp_symbols s JOIN csharp_symbols_fts f ON s.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(csharp_symbols_fts), s.typeName LIMIT ?`
      try {
        rows = db.prepare(sql).all(ftsQuery, ...params, limit) as unknown as CSharpSymbolRow[]
      } catch {
        rows = []
      }
    }

    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilterClauses(args, '')
      clauses.unshift(
        `(typeName LIKE ? ESCAPE '\\' OR fullName LIKE ? ESCAPE '\\' OR namespace LIKE ? ESCAPE '\\' OR memberNamesText LIKE ? ESCAPE '\\' OR baseTypesJson LIKE ? ESCAPE '\\' OR docSummary LIKE ? ESCAPE '\\')`,
      )
      const sql = `SELECT id, repo, project, side, realm, namespace, typeName, fullName, kind, filePath, startLine, endLine, isPartial, baseTypesJson, docSummary, membersJson FROM csharp_symbols WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(typeName) = LOWER(?) THEN 0 WHEN typeName LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END, typeName, fullName LIMIT ?`
      rows = db
        .prepare(sql)
        .all(pattern, pattern, pattern, pattern, pattern, pattern, ...params, query, `${escapeLikePattern(query)}%`, limit) as unknown as CSharpSymbolRow[]
    }
  }

  if (rows.length === 0) {
    return textResponse(
      `No C# symbols found matching "${query || '(filters)'}".\n(Tip: Broaden filters or try search_source for local variables/method bodies.)`,
    )
  }

  const header = `C# Symbols (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`
  return textResponse([header, ...rows.map(formatSymbolRow)].join('\n'))
}

export function registerSearchCSharpSymbolsTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'search_csharp_symbols',
    {
      title: 'Search C# Symbols',
      description:
        'Full-text search across indexed C# types and member names from Barotrauma, LuaCsForBarotraumaPlugin, and BaseBaroPlugin.',
      inputSchema: searchCSharpSymbolsInputSchema,
    },
    async args => {
      const r = searchCSharpSymbolsImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
