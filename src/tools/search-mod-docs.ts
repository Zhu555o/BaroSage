import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { buildFtsQuery, escapeLikePattern } from '../utils/fts.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const searchModDocsInputSchema = z.object({
  query: z
    .string()
    .default('')
    .describe('Search query matching doc title, path, category, headings, summary, or full markdown content.'),
  category: z
    .string()
    .optional()
    .describe(
      'Optional category filter: ItemComponents, EventActions, ContentTypes, Plugins, Plugins/Services, Misc, Intro, Editors, or root.',
    ),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20)
    .describe('Maximum results to return (default 20, max 100).'),
})

export type SearchModDocsInput = z.infer<typeof searchModDocsInputSchema>

interface ModDocRow {
  id: number
  repo: string
  docPath: string
  title: string
  category: string
  headingsText: string
  linksJson: string
  summary: string
  content: string
}

function buildSnippet(row: ModDocRow, query: string): string {
  const cleanSummary = row.summary.trim()
  if (query.length === 0) {
    return cleanSummary
  }

  const lowerQ = query.toLowerCase()
  const lowerSummary = cleanSummary.toLowerCase()
  if (lowerSummary.includes(lowerQ) || cleanSummary.length === 0) {
    if (cleanSummary.length > 0) return cleanSummary
  }

  // Extract a short single-line context window from full markdown when query matches the body.
  const firstTerm = query.split(/\s+/).find(t => t.length >= 2)?.toLowerCase() ?? lowerQ
  const idx = row.content.toLowerCase().indexOf(firstTerm)
  if (idx === -1) return cleanSummary

  const start = Math.max(0, idx - 60)
  const end = Math.min(row.content.length, idx + 140)
  const slice = row.content
    .slice(start, end)
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const prefix = start > 0 ? '…' : ''
  const suffix = end < row.content.length ? '…' : ''
  return `${prefix}${slice}${suffix}`
}

function formatHeadingsHint(headingsText: string): string | null {
  const items = headingsText
    .split(/\r?\n/)
    .map(h => h.replace(/^#+\s*/, '').trim())
    .filter(Boolean)
  if (items.length === 0) return null
  const shown = items.slice(0, 6)
  const extra = items.length > shown.length ? ` (+${items.length - shown.length} more)` : ''
  return `${shown.join(' · ')}${extra}`
}

function buildFilterClauses(
  args: Partial<SearchModDocsInput>,
  prefix: string,
): { clauses: string[]; params: SQLInputValue[] } {
  const clauses: string[] = []
  const params: SQLInputValue[] = []

  if (args.category && args.category.trim().length > 0) {
    clauses.push(`LOWER(${prefix}category) = LOWER(?)`)
    params.push(args.category.trim())
  }

  return { clauses, params }
}

function formatModDocRow(row: ModDocRow, query: string): string {
  const lines = [
    `- [${row.category}] ${row.title} — ${row.docPath}`,
    `    URI: barosage://moddocs/${row.docPath}`,
  ]
  const snippet = buildSnippet(row, query)
  if (snippet.length > 0) {
    lines.push(`    ${snippet}`)
  }
  const headings = formatHeadingsHint(row.headingsText)
  if (headings) {
    lines.push(`    headings: ${headings}`)
  }
  return lines.join('\n')
}

export function searchModDocsImpl(
  db: DatabaseSync,
  args: Partial<SearchModDocsInput> = {},
): McpToolResponse {
  const query = (args.query ?? '').trim()
  const limit = Math.min(100, Math.max(1, args.limit ?? 20))
  let rows: ModDocRow[] = []
  let usedFallback = false

  if (query.length === 0) {
    const { clauses, params } = buildFilterClauses(args, '')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    const sql = `SELECT id, repo, docPath, title, category, headingsText, linksJson, summary, content FROM mod_docs ${where} ORDER BY category, docPath LIMIT ?`
    rows = db.prepare(sql).all(...params, limit) as unknown as ModDocRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilterClauses(args, 'm.')
      clauses.unshift('mod_docs_fts MATCH ?')
      const sql = `SELECT m.id, m.repo, m.docPath, m.title, m.category, m.headingsText, m.linksJson, m.summary, m.content FROM mod_docs m JOIN mod_docs_fts f ON m.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(mod_docs_fts), m.docPath LIMIT ?`
      try {
        rows = db.prepare(sql).all(ftsQuery, ...params, limit) as unknown as ModDocRow[]
      } catch {
        rows = []
      }
    }

    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilterClauses(args, '')
      clauses.unshift(
        `(docPath LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR headingsText LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\')`,
      )
      const sql = `SELECT id, repo, docPath, title, category, headingsText, linksJson, summary, content FROM mod_docs WHERE ${clauses.join(' AND ')} ORDER BY CASE WHEN LOWER(title) = LOWER(?) THEN 0 WHEN LOWER(docPath) LIKE LOWER(?) ESCAPE '\\' THEN 1 ELSE 2 END, docPath LIMIT ?`
      rows = db
        .prepare(sql)
        .all(
          pattern,
          pattern,
          pattern,
          pattern,
          pattern,
          pattern,
          ...params,
          query,
          `%${escapeLikePattern(query)}%`,
          limit,
        ) as unknown as ModDocRow[]
    }
  }

  if (rows.length === 0) {
    return textResponse(
      `No BaroModDoc pages found matching "${query || '(filters)'}"${args.category ? ` (category=${args.category})` : ''}.\n(Tip: Remove the category filter or try get_mod_doc with a partial title/path.)`,
    )
  }

  const header = `BaroModDoc Pages (${rows.length} shown${usedFallback ? ', LIKE fallback' : ''}):`
  return textResponse([header, ...rows.map(row => formatModDocRow(row, query))].join('\n'))
}

export function registerSearchModDocsTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'search_mod_docs',
    {
      title: 'Search Official BaroModDoc',
      description:
        'Full-text search across indexed official BaroModDoc Markdown guides, XML component/event references, and native C# plugin service docs.',
      inputSchema: searchModDocsInputSchema,
    },
    async args => {
      const r = searchModDocsImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
