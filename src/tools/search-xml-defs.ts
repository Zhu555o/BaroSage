import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import type { BaroSageConfig } from '../config.ts'
import { buildFtsQuery, escapeLikePattern } from '../utils/fts.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const searchXmlDefsInputSchema = z.object({
  query: z
    .string()
    .default('')
    .describe('Search query matching identifier, name, display name, category, tags, or summary.'),
  repo: z
    .enum(['barotrauma', 'luacs', 'basebaroplugin', 'content', 'all'])
    .default('all')
    .describe('Filter by source repository.'),
  content_type: z
    .string()
    .optional()
    .describe('Filter by XML content type or category (e.g. "Item", "Affliction", "Mission", "Character").'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(25)
    .describe('Maximum results to return (default 25, max 100).'),
})

export type SearchXmlDefsInput = z.infer<typeof searchXmlDefsInputSchema>

interface XmlDefSummaryRow {
  id: number
  repo: string
  category: string
  contentType: string | null
  identifier: string
  name: string | null
  displayName: string | null
  variantOf: string | null
  isOverride: number
  tagsText: string
  filePath: string
  startLine: number
  endLine: number
  summary: string | null
}

function buildFilterClauses(
  args: Partial<SearchXmlDefsInput>,
  prefix: string,
): { clauses: string[]; params: SQLInputValue[] } {
  const clauses: string[] = []
  const params: SQLInputValue[] = []

  if (args.repo && args.repo !== 'all') {
    clauses.push(`${prefix}repo = ?`)
    params.push(args.repo)
  }
  if (args.content_type && args.content_type.trim().length > 0) {
    const ct = args.content_type.trim()
    clauses.push(`(LOWER(${prefix}contentType) = LOWER(?) OR LOWER(${prefix}category) = LOWER(?))`)
    params.push(ct, ct)
  }

  return { clauses, params }
}

function formatXmlDefRow(row: XmlDefSummaryRow): string {
  const labels = [row.repo, row.contentType ?? row.category]
  if (row.isOverride) labels.push('override')
  const title = row.displayName ?? row.name
  const parent = row.variantOf ? ` (variantOf: ${row.variantOf})` : ''
  const tags = row.tagsText ? ` | tags: ${row.tagsText}` : ''
  const summary = row.summary ? `\n    ${row.summary}` : ''
  return `- [${labels.join(' / ')}] ${row.identifier}${title ? ` — ${title}` : ''}${parent}\n    ${row.filePath}:${row.startLine}-${row.endLine}${tags}${summary}`
}

export function searchXmlDefsImpl(
  db: DatabaseSync,
  config: BaroSageConfig,
  args: Partial<SearchXmlDefsInput> = {},
): McpToolResponse {
  const query = (args.query ?? '').trim()
  const limit = Math.min(100, Math.max(1, args.limit ?? 25))
  let rows: XmlDefSummaryRow[] = []
  let usedFallback = false

  if (query.length === 0) {
    const { clauses, params } = buildFilterClauses(args, '')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    const sql = `SELECT id, repo, category, contentType, identifier, name, displayName, variantOf, isOverride, tagsText, filePath, startLine, endLine, summary FROM xml_defs ${where} ORDER BY CASE WHEN LOWER(category) = 'text' OR LOWER(COALESCE(contentType, '')) IN ('text', 'infotexts') THEN 1 ELSE 0 END ASC, category, identifier LIMIT ?`
    rows = db.prepare(sql).all(...params, limit) as unknown as XmlDefSummaryRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilterClauses(args, 'x.')
      clauses.unshift('xml_defs_fts MATCH ?')
      const sql = `SELECT x.id, x.repo, x.category, x.contentType, x.identifier, x.name, x.displayName, x.variantOf, x.isOverride, x.tagsText, x.filePath, x.startLine, x.endLine, x.summary FROM xml_defs x JOIN xml_defs_fts f ON x.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(x.category) = 'text' OR LOWER(COALESCE(x.contentType, '')) IN ('text', 'infotexts') THEN 1 ELSE 0 END ASC, bm25(xml_defs_fts), x.identifier LIMIT ?`
      try {
        rows = db.prepare(sql).all(ftsQuery, ...params, limit) as unknown as XmlDefSummaryRow[]
      } catch {
        rows = []
      }
    }

    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilterClauses(args, '')
      clauses.unshift(
        `(identifier LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR displayName LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR tagsText LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\')`,
      )
      const sql = `SELECT id, repo, category, contentType, identifier, name, displayName, variantOf, isOverride, tagsText, filePath, startLine, endLine, summary FROM xml_defs WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(category) = 'text' OR LOWER(COALESCE(contentType, '')) IN ('text', 'infotexts') THEN 1 ELSE 0 END ASC, CASE WHEN LOWER(identifier) = LOWER(?) THEN 0 ELSE 1 END, identifier LIMIT ?`
      rows = db
        .prepare(sql)
        .all(pattern, pattern, pattern, pattern, pattern, pattern, ...params, query, limit) as unknown as XmlDefSummaryRow[]
    }
  }

  const contentNote = !config.barotraumaContentDir
    ? '\n\n(Note: BAROTRAUMA_CONTENT_DIR is not configured, so vanilla Barotrauma Content/ XML files are not indexed. Set BAROTRAUMA_CONTENT_DIR and run `npm run refresh`, or use `search_xml_schema` to inspect authoritative C# [Serialize] XML attributes.)'
    : ''

  if (rows.length === 0) {
    return textResponse(
      `No XML definitions found matching "${query || '(filters)'}".${contentNote}`,
    )
  }

  const header = `XML Definitions (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`
  return textResponse([header, ...rows.map(formatXmlDefRow)].join('\n') + contentNote)
}

export function registerSearchXmlDefsTool(
  server: McpServer,
  getDb: () => DatabaseSync,
  config: BaroSageConfig,
): void {
  server.registerTool(
    'search_xml_defs',
    {
      title: 'Search XML Definitions',
      description:
        'Full-text search across indexed XML definitions from Barotrauma, LuaCs ContentPackageBuilder, and optional vanilla BAROTRAUMA_CONTENT_DIR.',
      inputSchema: searchXmlDefsInputSchema,
    },
    async args => {
      const r = searchXmlDefsImpl(getDb(), config, args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
