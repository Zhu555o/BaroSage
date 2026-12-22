import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { errorResponse, textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

const MAX_PARENT_DEPTH = 10

export const getXmlDefInputSchema = z.object({
  identifier: z
    .string()
    .min(1)
    .describe('Exact XML identifier (case-insensitive) or speciesname for Character definitions.'),
  content_type: z
    .string()
    .optional()
    .describe('Optional content type or category filter.'),
  repo: z
    .enum(['barotrauma', 'luacs', 'basebaroplugin', 'content', 'all'])
    .default('all')
    .describe('Optional repository filter.'),
  include_parent: z
    .boolean()
    .default(true)
    .describe('Resolve and append parent XML definitions referenced by variantOf.'),
})

export type GetXmlDefInput = z.infer<typeof getXmlDefInputSchema>

interface XmlDefFullRow {
  id: number
  repo: string
  category: string
  contentType: string | null
  identifier: string
  name: string | null
  displayName: string | null
  variantOf: string | null
  isOverride: number
  tagsJson: string
  filePath: string
  startLine: number
  endLine: number
  rawXml: string
  summary: string | null
  referencedHooksJson: string
}

function parseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function queryExactDefs(
  db: DatabaseSync,
  identifier: string,
  repo: 'barotrauma' | 'luacs' | 'basebaroplugin' | 'content' | 'all',
  contentType?: string,
): XmlDefFullRow[] {
  const clauses = ['LOWER(identifier) = LOWER(?)']
  const params: SQLInputValue[] = [identifier]

  if (repo !== 'all') {
    clauses.push('repo = ?')
    params.push(repo)
  }
  if (contentType && contentType.trim().length > 0) {
    const ct = contentType.trim()
    clauses.push('(LOWER(contentType) = LOWER(?) OR LOWER(category) = LOWER(?))')
    params.push(ct, ct)
  }

  const sql = `SELECT id, repo, category, contentType, identifier, name, displayName, variantOf, isOverride, tagsJson, filePath, startLine, endLine, rawXml, summary, referencedHooksJson FROM xml_defs WHERE ${clauses.join(' AND ')} ORDER BY isOverride DESC, repo, filePath, startLine`
  return db.prepare(sql).all(...params) as unknown as XmlDefFullRow[]
}

function formatFullDef(row: XmlDefFullRow, label?: string): string {
  const metaParts = [row.repo, row.contentType ?? row.category]
  if (row.isOverride) metaParts.push('OVERRIDE')
  const title = label ? `${label} ` : ''
  const tags = parseStringArray(row.tagsJson)
  const hooks = parseStringArray(row.referencedHooksJson)

  const lines = [
    `=== ${title}[${metaParts.join(' / ')}] ${row.identifier} — ${row.filePath}:${row.startLine}-${row.endLine} ===`,
  ]
  if (row.variantOf) lines.push(`variantOf: ${row.variantOf}`)
  if (tags.length > 0) lines.push(`tags: ${tags.join(', ')}`)
  if (hooks.length > 0) lines.push(`referencedHooks: ${hooks.join(', ')}`)
  lines.push('```xml', row.rawXml, '```')
  return lines.join('\n')
}

export function getXmlDefImpl(
  db: DatabaseSync,
  args: Partial<GetXmlDefInput> & { identifier: string },
): McpToolResponse {
  const identifier = args.identifier.trim()
  if (identifier.length === 0) {
    return errorResponse('identifier must be a non-empty string.')
  }

  const repo = args.repo ?? 'all'
  const contentType = args.content_type?.trim() || undefined
  const includeParent = args.include_parent ?? true

  const matches = queryExactDefs(db, identifier, repo, contentType)
  if (matches.length === 0) {
    return textResponse(
      `No XML definition found with exact identifier "${identifier}"${contentType ? ` (content_type=${contentType})` : ''}${repo !== 'all' ? ` (repo=${repo})` : ''}.\n(Tip: Try search_xml_defs for fuzzy matching, or search_xml_schema for C# [Serialize] XML docs.)`,
    )
  }

  const blocks: string[] = matches.map(row => formatFullDef(row))

  if (includeParent) {
    const visited = new Set<string>(matches.map(m => m.identifier.toLowerCase()))
    const queue: Array<{ parentId: string; categoryHint?: string; depth: number }> = []

    for (const row of matches) {
      if (row.variantOf && !visited.has(row.variantOf.toLowerCase())) {
        queue.push({
          parentId: row.variantOf,
          categoryHint: contentType ?? row.contentType ?? row.category,
          depth: 1,
        })
      }
    }

    while (queue.length > 0) {
      const next = queue.shift()!
      if (next.depth > MAX_PARENT_DEPTH) {
        blocks.push(`[NOTE] Stopped parent resolution at depth ${MAX_PARENT_DEPTH}.`)
        break
      }
      const key = next.parentId.toLowerCase()
      if (visited.has(key)) continue
      visited.add(key)

      let parents = queryExactDefs(db, next.parentId, repo, next.categoryHint)
      if (parents.length === 0 && next.categoryHint) {
        parents = queryExactDefs(db, next.parentId, repo, undefined)
      }
      if (parents.length === 0 && repo !== 'all') {
        parents = queryExactDefs(db, next.parentId, 'all', undefined)
      }

      if (parents.length === 0) {
        blocks.push(
          `--- Parent "${next.parentId}" (depth ${next.depth}) not found in index (may reside in vanilla BAROTRAUMA_CONTENT_DIR). ---`,
        )
        continue
      }

      for (const parent of parents) {
        blocks.push(formatFullDef(parent, `[Parent depth ${next.depth}]`))
        if (parent.variantOf && !visited.has(parent.variantOf.toLowerCase())) {
          queue.push({
            parentId: parent.variantOf,
            categoryHint: parent.contentType ?? parent.category,
            depth: next.depth + 1,
          })
        }
      }
    }
  }

  return textResponse(blocks.join('\n\n'))
}

export function registerGetXmlDefTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'get_xml_def',
    {
      title: 'Get XML Definition',
      description:
        'Fetch verbatim XML definition(s) by exact identifier (case-insensitive) with optional recursive variantOf parent resolution.',
      inputSchema: getXmlDefInputSchema,
    },
    async args => {
      const r = getXmlDefImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
