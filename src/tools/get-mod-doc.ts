import type { DatabaseSync } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { escapeLikePattern } from '../utils/fts.ts'
import { errorResponse, textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const getModDocInputSchema = z.object({
  doc_path: z
    .string()
    .min(1)
    .describe(
      'BaroModDoc path (e.g. "ItemComponents/Reactor.md", "ItemComponents/Reactor", "Plugins/Services/IBarotraumaPlugin") or page title.',
    ),
  start_line: z
    .number()
    .int()
    .min(1)
    .default(1)
    .describe('1-based starting line number.'),
  line_count: z
    .number()
    .int()
    .min(1)
    .max(2000)
    .default(250)
    .describe('Number of lines to return (default 250, max 2000).'),
})

export type GetModDocInput = z.infer<typeof getModDocInputSchema>

interface ModDocFullRow {
  docPath: string
  title: string
  category: string
  headingsText: string
  linksJson: string
  summary: string
  content: string
}

function normalizeDocLookup(raw: string): string {
  return raw
    .trim()
    .replaceAll('\\', '/')
    .replace(/^barosage:\/\/moddocs\//i, '')
    .replace(/^baromoddoc:(?:docs\/)?/i, '')
    .replace(/^\/+/, '')
}

function parseLinks(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function findModDoc(db: DatabaseSync, rawInput: string): {
  doc: ModDocFullRow | null
  suggestions: ModDocFullRow[]
} {
  const normalized = normalizeDocLookup(rawInput)
  const withMd = normalized.toLowerCase().endsWith('.md') ? normalized : `${normalized}.md`
  const withoutMd = normalized.toLowerCase().endsWith('.md')
    ? normalized.slice(0, -3)
    : normalized

  const selectCols = 'docPath, title, category, headingsText, linksJson, summary, content'

  const exactPath = db
    .prepare(`SELECT ${selectCols} FROM mod_docs WHERE LOWER(docPath) = LOWER(?) OR LOWER(docPath) = LOWER(?) LIMIT 1`)
    .get(normalized, withMd) as unknown as ModDocFullRow | undefined
  if (exactPath) return { doc: exactPath, suggestions: [] }

  const exactTitle = db
    .prepare(`SELECT ${selectCols} FROM mod_docs WHERE LOWER(title) = LOWER(?) OR LOWER(title) = LOWER(?) LIMIT 1`)
    .get(normalized, withoutMd) as unknown as ModDocFullRow | undefined
  if (exactTitle) return { doc: exactTitle, suggestions: [] }

  const pattern = `%${escapeLikePattern(withoutMd)}%`
  const partialMatches = db
    .prepare(
      `SELECT ${selectCols} FROM mod_docs WHERE LOWER(docPath) LIKE LOWER(?) ESCAPE '\\' OR LOWER(title) LIKE LOWER(?) ESCAPE '\\' ORDER BY CASE WHEN LOWER(docPath) LIKE LOWER(?) ESCAPE '\\' THEN 0 ELSE 1 END, docPath LIMIT 5`,
    )
    .all(pattern, pattern, `%/${escapeLikePattern(withoutMd)}.md`) as unknown as ModDocFullRow[]

  if (partialMatches.length === 1) {
    return { doc: partialMatches[0], suggestions: [] }
  }

  return { doc: null, suggestions: partialMatches }
}

export function getModDocImpl(
  db: DatabaseSync,
  args: Partial<GetModDocInput> & { doc_path: string },
): McpToolResponse {
  const rawPath = args.doc_path.trim()
  if (rawPath.length === 0) {
    return errorResponse('doc_path must be a non-empty string.')
  }

  const startLine = Math.max(1, args.start_line ?? 1)
  const lineCount = Math.min(2000, Math.max(1, args.line_count ?? 250))

  const { doc, suggestions } = findModDoc(db, rawPath)
  if (!doc) {
    const hint =
      suggestions.length > 0
        ? `\nDid you mean:\n${suggestions.map(s => `- [${s.category}] ${s.title} — ${s.docPath}`).join('\n')}`
        : '\n(Tip: Use search_mod_docs to discover available pages.)'
    return errorResponse(`BaroModDoc page not found for "${rawPath}".${hint}`)
  }

  const lines = doc.content.split(/\r?\n/)
  const totalLines = lines.length
  if (startLine > totalLines) {
    return errorResponse(
      `start_line ${startLine} exceeds document length (${totalLines} lines) in ${doc.docPath}.`,
    )
  }

  const endLine = Math.min(totalLines, startLine + lineCount - 1)
  const slice = lines.slice(startLine - 1, endLine)
  const links = parseLinks(doc.linksJson)

  const out: string[] = [
    `Title: ${doc.title}`,
    `Category: ${doc.category}`,
    `Path: ${doc.docPath}`,
    `URI: barosage://moddocs/${doc.docPath}`,
    `Lines: ${startLine}-${endLine} of ${totalLines}`,
    '',
    ...slice,
  ]

  if (endLine < totalLines) {
    out.push(
      `\n[TRUNCATED] Showing ${slice.length}/${totalLines} lines (${totalLines - endLine} remaining).`,
    )
    out.push(`(Tip: Call get_mod_doc with doc_path="${doc.docPath}" and start_line=${endLine + 1} to continue.)`)
  }

  if (links.length > 0) {
    const shownLinks = links.slice(0, 20)
    const extra = links.length > shownLinks.length ? ` (+${links.length - shownLinks.length} more)` : ''
    out.push(
      '',
      `Related links (${links.length})${extra}:`,
      ...shownLinks.map(l => `- barosage://moddocs/${l}`),
    )
  }

  return textResponse(out.join('\n'))
}

export function registerGetModDocTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'get_mod_doc',
    {
      title: 'Get Official BaroModDoc Page',
      description:
        'Fetch an official BaroModDoc Markdown page by docPath (with or without .md) or title, returning line-sliced content and related internal links.',
      inputSchema: getModDocInputSchema,
    },
    async args => {
      const r = getModDocImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
