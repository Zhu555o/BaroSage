import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { buildFtsQuery, escapeLikePattern } from '../utils/fts.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'

export const searchXmlSchemaInputSchema = z.object({
  query: z
    .string()
    .default('')
    .describe('Search query matching owner type, member name, XML attribute name, or description.'),
  type_name: z
    .string()
    .optional()
    .describe('Filter by owning C# type name or full name (e.g. "Reactor", "Holdable", "AfflictionPrefab").'),
  base_category: z
    .string()
    .default('all')
    .describe('Filter by inferred category: ItemComponent, EventAction, Affliction, Mission, CharacterAbility, Prefab, Other, or all.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(25)
    .describe('Maximum results to return (default 25, max 100).'),
})

export type SearchXmlSchemaInput = z.infer<typeof searchXmlSchemaInputSchema>

interface SerializePropRow {
  id: number
  repo: string
  ownerType: string
  ownerFullName: string | null
  memberName: string
  memberType: string | null
  xmlName: string | null
  defaultValue: string | null
  isSaveable: number
  description: string | null
  filePath: string
  line: number
  realm: string
}

interface SymbolCategoryHint {
  baseTypesJson: string
  ancestorBases: string[]
  namespace: string | null
  filePath: string
}

function parseBaseTypeNames(raw: string | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((v): v is string => typeof v === 'string')
      .map(v => v.trim().replace(/<.*>$/, ''))
      .filter(Boolean)
  } catch {
    return []
  }
}

function classifySerializeCategory(
  row: SerializePropRow,
  hint: SymbolCategoryHint | undefined,
): string {
  const pathText = (hint?.filePath ?? row.filePath).replaceAll('\\', '/')
  const ns = `${row.ownerFullName ?? ''} ${hint?.namespace ?? ''}`
  const bases = `${hint?.baseTypesJson ?? ''} ${(hint?.ancestorBases ?? []).join(' ')}`
  const full = `${ns} ${bases}`

  if (
    pathText.includes('/ItemComponents/') ||
    /\bBarotrauma\.Items\.Components\b/i.test(ns) ||
    /\bItemComponent\b/i.test(full)
  ) {
    return 'ItemComponent'
  }
  if (pathText.includes('/EventActions/') || /\bEventAction\b/i.test(full)) {
    return 'EventAction'
  }
  if (pathText.includes('/Afflictions/') || /\bAffliction(Prefab)?\b/i.test(full)) {
    return 'Affliction'
  }
  if (pathText.includes('/Missions/') || /\bMission(Prefab)?\b/i.test(full)) {
    return 'Mission'
  }
  if (
    pathText.includes('/Abilities/') ||
    pathText.includes('/Talents/') ||
    /\bCharacterAbility|AbilityEffect\b/i.test(full)
  ) {
    return 'CharacterAbility'
  }
  if (/Prefab$/i.test(row.ownerType) || /\b(MapEntity)?Prefab\b/i.test(full)) {
    return 'Prefab'
  }
  return 'Other'
}

function lookupSymbolHints(
  db: DatabaseSync,
  rows: SerializePropRow[],
): Map<string, SymbolCategoryHint> {
  const map = new Map<string, SymbolCategoryHint>()
  if (rows.length === 0) return map

  const stmtFull = db.prepare(
    'SELECT baseTypesJson, namespace, filePath FROM csharp_symbols WHERE fullName = ? LIMIT 1',
  )
  const stmtShort = db.prepare(
    'SELECT baseTypesJson, namespace, filePath FROM csharp_symbols WHERE typeName = ? LIMIT 1',
  )

  const resolveRow = (name: string, isFull: boolean): { baseTypesJson: string; namespace: string | null; filePath: string } | undefined => {
    try {
      const hit = isFull
        ? (stmtFull.get(name) as unknown as { baseTypesJson: string; namespace: string | null; filePath: string } | undefined)
        : undefined
      if (hit) return hit
      const short = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name
      return stmtShort.get(short) as unknown as { baseTypesJson: string; namespace: string | null; filePath: string } | undefined
    } catch {
      return undefined
    }
  }

  for (const row of rows) {
    const key = row.ownerFullName ?? row.ownerType
    if (map.has(key)) continue
    const initial = row.ownerFullName
      ? resolveRow(row.ownerFullName, true)
      : resolveRow(row.ownerType, false)
    if (!initial) continue

    // Follow up to 2 hops of baseTypes so abstract bases (e.g. ReactorBase -> Powered -> ItemComponent) resolve cleanly.
    const ancestorBases: string[] = []
    const visited = new Set<string>([row.ownerType.toLowerCase()])
    let frontier = parseBaseTypeNames(initial.baseTypesJson)
    for (let hop = 0; hop < 2 && frontier.length > 0; hop++) {
      const nextFrontier: string[] = []
      for (const base of frontier) {
        const lower = base.toLowerCase()
        if (visited.has(lower)) continue
        visited.add(lower)
        ancestorBases.push(base)
        const parent = resolveRow(base, base.includes('.'))
        if (parent) {
          nextFrontier.push(...parseBaseTypeNames(parent.baseTypesJson))
        }
      }
      frontier = nextFrontier
    }

    map.set(key, {
      ...initial,
      ancestorBases,
    })
  }

  return map
}

function buildFilterClauses(
  args: Partial<SearchXmlSchemaInput>,
  prefix: string,
): { clauses: string[]; params: SQLInputValue[] } {
  const clauses: string[] = []
  const params: SQLInputValue[] = []

  if (args.type_name && args.type_name.trim().length > 0) {
    const tn = args.type_name.trim()
    const pattern = `%${escapeLikePattern(tn)}%`
    clauses.push(
      `(LOWER(${prefix}ownerType) = LOWER(?) OR LOWER(${prefix}ownerFullName) = LOWER(?) OR ${prefix}ownerType LIKE ? ESCAPE '\\' OR ${prefix}ownerFullName LIKE ? ESCAPE '\\')`,
    )
    params.push(tn, tn, pattern, pattern)
  }

  return { clauses, params }
}

function formatRow(row: SerializePropRow, category: string): string {
  const attrName = row.xmlName ?? row.memberName
  const owner = row.ownerFullName ?? row.ownerType
  const typePart = row.memberType ? `: ${row.memberType}` : ''
  const defaultPart = row.defaultValue !== null ? ` = ${row.defaultValue}` : ''
  const saveablePart = row.isSaveable ? ' [saveable]' : ''
  const desc = row.description ? `\n    ${row.description}` : ''
  return `- [${category} / ${row.realm}] ${owner}.${attrName} (C# ${row.memberName}${typePart}${defaultPart})${saveablePart}\n    ${row.repo}:${row.filePath}:${row.line}${desc}`
}

export function searchXmlSchemaImpl(
  db: DatabaseSync,
  args: Partial<SearchXmlSchemaInput> = {},
): McpToolResponse {
  const query = (args.query ?? '').trim()
  const baseCategory = (args.base_category ?? 'all').trim()
  const filterByCategory = baseCategory.length > 0 && baseCategory.toLowerCase() !== 'all'
  const limit = Math.min(100, Math.max(1, args.limit ?? 25))
  const fetchLimit = filterByCategory ? Math.max(limit * 10, 500) : limit

  let rows: SerializePropRow[] = []
  let usedFallback = false

  if (query.length === 0) {
    const { clauses, params } = buildFilterClauses(args, '')
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    const sql = `SELECT id, repo, ownerType, ownerFullName, memberName, memberType, xmlName, defaultValue, isSaveable, description, filePath, line, realm FROM xml_serialize_props ${where} ORDER BY ownerType, memberName LIMIT ?`
    rows = db.prepare(sql).all(...params, fetchLimit) as unknown as SerializePropRow[]
  } else {
    const ftsQuery = buildFtsQuery(query)
    if (ftsQuery) {
      const { clauses, params } = buildFilterClauses(args, 'p.')
      clauses.unshift('xml_serialize_props_fts MATCH ?')
      const sql = `SELECT p.id, p.repo, p.ownerType, p.ownerFullName, p.memberName, p.memberType, p.xmlName, p.defaultValue, p.isSaveable, p.description, p.filePath, p.line, p.realm FROM xml_serialize_props p JOIN xml_serialize_props_fts f ON p.id = f.rowid WHERE ${clauses.join(' AND ')} ORDER BY bm25(xml_serialize_props_fts), p.ownerType, p.memberName LIMIT ?`
      try {
        rows = db.prepare(sql).all(ftsQuery, ...params, fetchLimit) as unknown as SerializePropRow[]
      } catch {
        rows = []
      }
    }

    if (rows.length === 0) {
      usedFallback = true
      const pattern = `%${escapeLikePattern(query)}%`
      const { clauses, params } = buildFilterClauses(args, '')
      clauses.unshift(
        `(ownerType LIKE ? ESCAPE '\\' OR ownerFullName LIKE ? ESCAPE '\\' OR memberName LIKE ? ESCAPE '\\' OR xmlName LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')`,
      )
      const sql = `SELECT id, repo, ownerType, ownerFullName, memberName, memberType, xmlName, defaultValue, isSaveable, description, filePath, line, realm FROM xml_serialize_props WHERE ${clauses.join(' AND ')} ORDER BY ownerType, memberName LIMIT ?`
      rows = db
        .prepare(sql)
        .all(pattern, pattern, pattern, pattern, pattern, ...params, fetchLimit) as unknown as SerializePropRow[]
    }
  }

  const hints = lookupSymbolHints(db, rows)
  const annotated = rows
    .map(row => ({
      row,
      category: classifySerializeCategory(row, hints.get(row.ownerFullName ?? row.ownerType)),
    }))
    .filter(item =>
      !filterByCategory || item.category.toLowerCase() === baseCategory.toLowerCase(),
    )
    .slice(0, limit)

  if (annotated.length === 0) {
    return textResponse(
      `No [Serialize] XML schema properties found matching "${query || '(filters)'}"${filterByCategory ? ` (base_category=${baseCategory})` : ''}.\n(Tip: Try removing base_category or searching with search_csharp_symbols.)`,
    )
  }

  const header = `XML [Serialize] Schema (${annotated.length} shown${usedFallback ? ', LIKE fallback' : ''}):`
  return textResponse([header, ...annotated.map(a => formatRow(a.row, a.category))].join('\n'))
}

export function registerSearchXmlSchemaTool(
  server: McpServer,
  getDb: () => DatabaseSync,
): void {
  server.registerTool(
    'search_xml_schema',
    {
      title: 'Search XML [Serialize] Schema',
      description:
        'Search authoritative Barotrauma C# [Serialize(...)] XML attribute names, types, defaults, descriptions, and source locations.',
      inputSchema: searchXmlSchemaInputSchema,
    },
    async args => {
      const r = searchXmlSchemaImpl(getDb(), args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
