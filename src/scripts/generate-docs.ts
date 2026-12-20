import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { loadConfig, type BaroSageConfig } from '../config.ts'
import { getMeta, openDatabase } from '../db/schema.ts'
import { RESOURCE_CATALOG, TOOL_CATALOG } from '../tools/catalog.ts'
import type { IndexStats, SourcesManifest, ToolCatalogEntry } from '../types.ts'
import { formatCount } from '../utils/format.ts'
import { collectSourcesManifest } from '../utils/git-info.ts'

export interface HistoryEntry {
  barotraumaCommit: string | null
  barotraumaVersion: string | null
  luacsCommit: string | null
  luacsGameVersion: string | null
  contentConfigured: boolean
  stats: Omit<IndexStats, 'generatedAt'>
  recordedAt: string
}

export interface GenerateDocsOptions {
  check?: boolean
}

export interface GenerateDocsResult {
  updatedFiles: string[]
  driftedFiles: string[]
  stats: IndexStats
}

function escapeMdCell(value: string | null | undefined, maxLen = 140): string {
  if (!value) return '—'
  const single = value
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .replaceAll('|', '\\|')
    .trim()
  if (single.length === 0) return '—'
  return single.length > maxLen ? `${single.slice(0, maxLen - 1)}…` : single
}

function codeSpan(value: string | null | undefined): string {
  if (!value) return '—'
  const sanitized = value
    .replace(/\r?\n/g, ' ')
    .replaceAll('`', "'")
    .replaceAll('|', '\\|')
    .trim()
  return sanitized ? `\`${sanitized}\`` : '—'
}

function readJsonFile<T>(filePath: string): T | null {
  if (!existsSync(filePath)) return null
  try {
    return JSON.parse(readFileSync(filePath, 'utf8')) as T
  } catch {
    return null
  }
}

function tableCount(db: DatabaseSync, table: string): number {
  const row = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number } | undefined
  return row?.c ?? 0
}

function loadManifestForDocs(db: DatabaseSync, config: BaroSageConfig): SourcesManifest {
  const disk = readJsonFile<SourcesManifest>(config.manifestPath)
  if (disk) return disk

  const metaJson = getMeta(db, 'sources_manifest_json')
  if (metaJson) {
    try {
      return JSON.parse(metaJson) as SourcesManifest
    } catch {
      // Fall through to live inspect.
    }
  }

  return collectSourcesManifest(config)
}

function readStats(db: DatabaseSync): IndexStats {
  const indexedAt = getMeta(db, 'indexed_at') ?? 'unknown'
  return {
    generatedAt: indexedAt,
    csharpSymbols: tableCount(db, 'csharp_symbols'),
    xmlSerializeProps: tableCount(db, 'xml_serialize_props'),
    xmlDefs: tableCount(db, 'xml_defs'),
    luaHooks: tableCount(db, 'lua_hooks'),
    luaGlobals: tableCount(db, 'lua_globals'),
    harmonyPatches: tableCount(db, 'harmony_patches'),
    consoleCommands: tableCount(db, 'console_commands'),
  }
}

function sameSnapshot(a: HistoryEntry, b: HistoryEntry): boolean {
  return (
    a.barotraumaCommit === b.barotraumaCommit &&
    a.barotraumaVersion === b.barotraumaVersion &&
    a.luacsCommit === b.luacsCommit &&
    a.luacsGameVersion === b.luacsGameVersion &&
    a.contentConfigured === b.contentConfigured &&
    a.stats.csharpSymbols === b.stats.csharpSymbols &&
    a.stats.xmlSerializeProps === b.stats.xmlSerializeProps &&
    a.stats.xmlDefs === b.stats.xmlDefs &&
    a.stats.luaHooks === b.stats.luaHooks &&
    a.stats.luaGlobals === b.stats.luaGlobals &&
    a.stats.harmonyPatches === b.stats.harmonyPatches &&
    a.stats.consoleCommands === b.stats.consoleCommands
  )
}

function formatDelta(current: number, previous: number | undefined): string {
  if (previous === undefined) return '—'
  const delta = current - previous
  if (delta === 0) return '0'
  return delta > 0 ? `+${formatCount(delta)}` : formatCount(delta)
}

function formatManifestHeader(manifest: SourcesManifest): string {
  const bt = manifest.repos.barotrauma
  const lc = manifest.repos.luacs
  const ct = manifest.repos.content
  return [
    `> Auto-generated from \`data/index.db\` by \`npm run docs:update\`. Do not edit manually.`,
    `> **Barotrauma:** ${bt.exists ? `\`${bt.commit?.slice(0, 8) ?? 'unknown'}\` (v${bt.gameVersion ?? '?'})` : 'missing'} · ` +
      `**LuaCs:** ${lc.exists ? `\`${lc.commit?.slice(0, 8) ?? 'unknown'}\` (game v${lc.gameVersion ?? '?'}, mod v${lc.modVersion ?? '?'})` : 'missing'} · ` +
      `**Vanilla Content XML:** ${ct.exists ? `${formatCount(ct.fileCount ?? 0)} files` : 'not configured'}`,
  ].join('\n')
}

function renderToolsDoc(manifest: SourcesManifest): string {
  const lines: string[] = [
    '# MCP Tools & Resources Catalog',
    '',
    formatManifestHeader(manifest),
    '',
    `Total: **${TOOL_CATALOG.length}** tools, **${RESOURCE_CATALOG.length}** resources.`,
    '',
    '## Tools Summary',
    '',
    '| Tool | Category | Description |',
    '| --- | --- | --- |',
  ]

  for (const tool of TOOL_CATALOG) {
    lines.push(
      `| ${codeSpan(tool.name)} | ${escapeMdCell(tool.category)} | ${escapeMdCell(tool.description, 1000)} |`,
    )
  }

  lines.push('', '## Tool Parameter Reference', '')

  for (const tool of TOOL_CATALOG) {
    const entry = tool as ToolCatalogEntry
    lines.push(`### \`${entry.name}\``, '')
    if (entry.title) {
      lines.push(`**${entry.title}** — ${entry.description}`, '')
    } else {
      lines.push(entry.description, '')
    }

    if (entry.parameters && entry.parameters.length > 0) {
      lines.push('| Parameter | Type | Required | Default | Description |')
      lines.push('| --- | --- | --- | --- | --- |')
      for (const p of entry.parameters) {
        lines.push(
          `| ${codeSpan(p.name)} | ${codeSpan(p.type)} | ${p.required ? 'Yes' : 'No'} | ${p.default !== undefined ? codeSpan(String(p.default)) : '—'} | ${escapeMdCell(p.description, 1000)} |`,
        )
      }
      lines.push('')
    } else {
      lines.push('_No required parameters._', '')
    }
  }

  lines.push('## MCP Resources', '')
  lines.push('| Name | URI Template | MIME Type | Description |')
  lines.push('| --- | --- | --- | --- |')
  for (const res of RESOURCE_CATALOG) {
    lines.push(
      `| ${codeSpan(res.name)} | ${codeSpan(res.uriTemplate)} | ${codeSpan(res.mimeType)} | ${escapeMdCell(res.description, 1000)} |`,
    )
  }
  lines.push('')
  return lines.join('\n')
}

interface LuaHookRow {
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

function renderLuaHooksDoc(db: DatabaseSync, manifest: SourcesManifest): string {
  const rows = db
    .prepare(
      `SELECT luaName, eventInterface, eventMethod, targetType, targetMethod, realm,
              returnBehavior, signature, docSummary, sourceKind, filePath, line
       FROM lua_hooks
       ORDER BY sourceKind ASC, realm ASC, luaName ASC, filePath ASC, line ASC`,
    )
    .all() as unknown as LuaHookRow[]

  const grouped = new Map<string, LuaHookRow[]>()
  for (const row of rows) {
    const key = row.sourceKind
    const bucket = grouped.get(key)
    if (bucket) bucket.push(row)
    else grouped.set(key, [row])
  }

  const lines: string[] = [
    '# LuaCs Lua Hooks & Events Reference',
    '',
    formatManifestHeader(manifest),
    '',
    `Total indexed entries: **${formatCount(rows.length)}** across **${grouped.size}** source categories.`,
    '',
  ]

  if (rows.length === 0) {
    lines.push('_No Lua hooks indexed yet._', '')
    return lines.join('\n')
  }

  lines.push('## Summary by Source Kind', '', '| Source Kind | Count |', '| --- | ---: |')
  for (const [kind, bucket] of grouped) {
    lines.push(`| ${codeSpan(kind)} | ${formatCount(bucket.length)} |`)
  }
  lines.push('')

  for (const [kind, bucket] of grouped) {
    lines.push(`## \`${kind}\` (${formatCount(bucket.length)})`, '')
    lines.push('| Lua Hook / Event | Realm | Event Interface | Target Method | Return / Doc Summary | Source |')
    lines.push('| --- | --- | --- | --- | --- | --- |')
    for (const row of bucket) {
      const target = row.targetType
        ? `${row.targetType}${row.targetMethod ? `.${row.targetMethod}` : ''}`
        : null
      const iface = row.eventInterface
        ? `${row.eventInterface}${row.eventMethod ? `.${row.eventMethod}` : ''}`
        : null
      const doc = [row.returnBehavior, row.docSummary, row.signature]
        .filter(Boolean)
        .join(' — ')
      lines.push(
        `| ${codeSpan(row.luaName)} | ${row.realm} | ${codeSpan(iface)} | ${codeSpan(target)} | ${escapeMdCell(doc, 160)} | ${codeSpan(`${row.filePath}:${row.line}`)} |`,
      )
    }
    lines.push('')
  }

  return lines.join('\n')
}

interface LuaGlobalRow {
  name: string
  kind: string
  targetCsType: string | null
  realm: string
  isRestricted: number
  description: string | null
  filePath: string
  line: number
}

function renderLuaGlobalsDoc(db: DatabaseSync, manifest: SourcesManifest): string {
  const rows = db
    .prepare(
      `SELECT name, kind, targetCsType, realm, isRestricted, description, filePath, line
       FROM lua_globals
       ORDER BY kind ASC, realm ASC, name ASC, filePath ASC, line ASC`,
    )
    .all() as unknown as LuaGlobalRow[]

  const grouped = new Map<string, LuaGlobalRow[]>()
  for (const row of rows) {
    const bucket = grouped.get(row.kind)
    if (bucket) bucket.push(row)
    else grouped.set(row.kind, [row])
  }

  const lines: string[] = [
    '# LuaCs Lua Globals & C# Bindings',
    '',
    formatManifestHeader(manifest),
    '',
    `Total indexed entries: **${formatCount(rows.length)}** across **${grouped.size}** binding kinds.`,
    '',
  ]

  if (rows.length === 0) {
    lines.push('_No Lua globals indexed yet._', '')
    return lines.join('\n')
  }

  lines.push('## Summary by Binding Kind', '', '| Kind | Count |', '| --- | ---: |')
  for (const [kind, bucket] of grouped) {
    lines.push(`| ${codeSpan(kind)} | ${formatCount(bucket.length)} |`)
  }
  lines.push('')

  for (const [kind, bucket] of grouped) {
    lines.push(`## \`${kind}\` (${formatCount(bucket.length)})`, '')
    lines.push('| Lua Name | Realm | C# Target Type | Restricted | Description | Source |')
    lines.push('| --- | --- | --- | --- | --- | --- |')
    for (const row of bucket) {
      lines.push(
        `| ${codeSpan(row.name)} | ${row.realm} | ${codeSpan(row.targetCsType)} | ${row.isRestricted ? 'Yes' : 'No'} | ${escapeMdCell(row.description, 120)} | ${codeSpan(`${row.filePath}:${row.line}`)} |`,
      )
    }
    lines.push('')
  }

  return lines.join('\n')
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

function renderHarmonyPatchesDoc(db: DatabaseSync, manifest: SourcesManifest): string {
  const rows = db
    .prepare(
      `SELECT targetType, targetMethod, patchType, patchClass, patchMethod, realm, emitsHook, filePath, line
       FROM harmony_patches
       ORDER BY targetType ASC, targetMethod ASC, patchType ASC, patchClass ASC, patchMethod ASC, line ASC`,
    )
    .all() as unknown as HarmonyPatchRow[]

  const lines: string[] = [
    '# Harmony Patch Map',
    '',
    formatManifestHeader(manifest),
    '',
    `Total indexed patches: **${formatCount(rows.length)}**.`,
    '',
  ]

  if (rows.length === 0) {
    lines.push('_No Harmony patches indexed yet._', '')
    return lines.join('\n')
  }

  lines.push('| Target Type | Target Method | Patch Type | Patch Method | Realm | Emitted Hooks | Source |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- |')
  for (const row of rows) {
    let emits = row.emitsHook
    if (emits && emits.startsWith('[')) {
      try {
        const parsed = JSON.parse(emits) as unknown
        if (Array.isArray(parsed)) {
          emits = parsed.length > 0 ? parsed.map(String).join(', ') : null
        }
      } catch {
        // Keep raw string.
      }
    }
    lines.push(
      `| ${codeSpan(row.targetType)} | ${codeSpan(row.targetMethod)} | ${row.patchType} | ${codeSpan(`${row.patchClass}.${row.patchMethod}`)} | ${row.realm} | ${escapeMdCell(emits, 100)} | ${codeSpan(`${row.filePath}:${row.line}`)} |`,
    )
  }
  lines.push('')
  return lines.join('\n')
}

interface SerializePropRow {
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

function inferSchemaCategory(row: SerializePropRow): string {
  const pathLower = row.filePath.toLowerCase()
  const owner = row.ownerFullName ?? row.ownerType
  if (pathLower.includes('/items/components/') || owner.includes('.Items.Components.')) {
    return 'ItemComponent'
  }
  if (pathLower.includes('/eventactions/') || owner.endsWith('Action')) {
    return 'EventAction'
  }
  if (pathLower.includes('/afflictions/') || row.ownerType.startsWith('Affliction')) {
    return 'Affliction'
  }
  if (pathLower.includes('/missions/') || row.ownerType.endsWith('Mission')) {
    return 'Mission'
  }
  if (pathLower.includes('/abilities/') || owner.includes('.Abilities.')) {
    return 'CharacterAbility'
  }
  if (row.ownerType.endsWith('Prefab')) {
    return 'Prefab'
  }
  return 'Other'
}

function renderXmlSchemaDoc(db: DatabaseSync, manifest: SourcesManifest): string {
  const rows = db
    .prepare(
      `SELECT ownerType, ownerFullName, memberName, memberType, xmlName, defaultValue, isSaveable, description, filePath, line, realm
       FROM xml_serialize_props
       ORDER BY ownerType ASC, memberName ASC, filePath ASC, line ASC`,
    )
    .all() as unknown as SerializePropRow[]

  const byCategory = new Map<string, SerializePropRow[]>()
  for (const row of rows) {
    const cat = inferSchemaCategory(row)
    const bucket = byCategory.get(cat)
    if (bucket) bucket.push(row)
    else byCategory.set(cat, [row])
  }

  const orderedCategories = Array.from(byCategory.entries()).sort((a, b) =>
    a[0].localeCompare(b[0]),
  )

  const documentedCount = rows.filter(r => r.description && r.description.trim().length > 0).length

  const lines: string[] = [
    '# Barotrauma XML `[Serialize]` Schema Catalog',
    '',
    formatManifestHeader(manifest),
    '',
    `Total indexed properties: **${formatCount(rows.length)}** (**${formatCount(documentedCount)}** with official \`description:\` text).`,
    '',
    '> Vanilla Barotrauma `Content/` XMLs are not included in the git repository; these C# `[Serialize(...)]` attributes serve as the authoritative living XML schema even when `BAROTRAUMA_CONTENT_DIR` is unset.',
    '',
  ]

  if (rows.length === 0) {
    lines.push('_No `[Serialize]` properties indexed yet._', '')
    return lines.join('\n')
  }

  lines.push('## Summary by Category', '', '| Category | Properties | Documented | Distinct Types |', '| --- | ---: | ---: | ---: |')
  for (const [cat, bucket] of orderedCategories) {
    const docCnt = bucket.filter(r => r.description && r.description.trim().length > 0).length
    const typeCnt = new Set(bucket.map(r => r.ownerType)).size
    lines.push(`| ${codeSpan(cat)} | ${formatCount(bucket.length)} | ${formatCount(docCnt)} | ${formatCount(typeCnt)} |`)
  }
  lines.push('')

  for (const [cat, bucket] of orderedCategories) {
    const documented = bucket.filter(r => r.description && r.description.trim().length > 0)
    const preview = documented.length > 0 ? documented.slice(0, 60) : bucket.slice(0, 30)
    lines.push(`## \`${cat}\` (showing ${preview.length} of ${formatCount(bucket.length)})`, '')
    lines.push('| Owner Type | Property / XML Name | Type | Default | Description |')
    lines.push('| --- | --- | --- | --- | --- |')
    for (const row of preview) {
      const propLabel = row.xmlName && row.xmlName !== row.memberName
        ? `${row.memberName} (\`${row.xmlName}\`)`
        : `${row.memberName}`
      lines.push(
        `| ${codeSpan(row.ownerType)} | ${propLabel} | ${codeSpan(row.memberType)} | ${codeSpan(row.defaultValue)} | ${escapeMdCell(row.description, 150)} |`,
      )
    }
    if (preview.length < bucket.length) {
      lines.push('', `_Use the \`search_xml_schema\` MCP tool to query all ${formatCount(bucket.length)} properties in \`${cat}\`._`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

interface ConsoleCommandRow {
  repo: string
  name: string
  realm: string
  usage: string | null
  help: string | null
  filePath: string
  line: number
}

function renderConsoleCommandsDoc(db: DatabaseSync, manifest: SourcesManifest): string {
  const rows = db
    .prepare(
      `SELECT repo, name, realm, usage, help, filePath, line
       FROM console_commands
       ORDER BY repo ASC, realm ASC, name ASC, filePath ASC, line ASC`,
    )
    .all() as unknown as ConsoleCommandRow[]

  const lines: string[] = [
    '# Console Commands Reference',
    '',
    formatManifestHeader(manifest),
    '',
    `Total indexed commands: **${formatCount(rows.length)}**.`,
    '',
  ]

  if (rows.length === 0) {
    lines.push('_No console commands indexed yet._', '')
    return lines.join('\n')
  }

  lines.push('| Repo | Command | Realm | Help / Usage | Source |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const row of rows) {
    const desc = [row.usage, row.help].filter(Boolean).join(' — ')
    lines.push(
      `| ${row.repo} | ${codeSpan(row.name)} | ${row.realm} | ${escapeMdCell(desc, 160)} | ${codeSpan(`${row.filePath}:${row.line}`)} |`,
    )
  }
  lines.push('')
  return lines.join('\n')
}

function renderIndexReportDoc(
  manifest: SourcesManifest,
  stats: IndexStats,
  history: HistoryEntry[],
): string {
  const bt = manifest.repos.barotrauma
  const lc = manifest.repos.luacs
  const ct = manifest.repos.content
  const previous = history.length >= 2 ? history[history.length - 2] : undefined

  const lines: string[] = [
    '# BaroSage Index Report',
    '',
    formatManifestHeader(manifest),
    '',
    '## Upstream Sources',
    '',
    '| Source | Status | Branch | Commit | Version |',
    '| --- | --- | --- | --- | --- |',
    `| \`barotrauma\` | ${bt.exists ? 'Indexed' : 'Missing'} | ${codeSpan(bt.branch)} | ${codeSpan(bt.commit?.slice(0, 8))} | ${codeSpan(bt.gameVersion)} |`,
    `| \`luacs\` | ${lc.exists ? 'Indexed' : 'Missing'} | ${codeSpan(lc.branch)} | ${codeSpan(lc.commit?.slice(0, 8))} | game ${codeSpan(lc.gameVersion)} / mod ${codeSpan(lc.modVersion)} |`,
    `| \`content\` | ${ct.exists ? `${formatCount(ct.fileCount ?? 0)} XML files` : 'Not configured'} | — | — | — |`,
    '',
    '## Table Counts',
    '',
    '| Entity Table | Count | Delta vs Previous |',
    '| --- | ---: | ---: |',
    `| \`csharp_symbols\` | ${formatCount(stats.csharpSymbols)} | ${formatDelta(stats.csharpSymbols, previous?.stats.csharpSymbols)} |`,
    `| \`xml_serialize_props\` | ${formatCount(stats.xmlSerializeProps)} | ${formatDelta(stats.xmlSerializeProps, previous?.stats.xmlSerializeProps)} |`,
    `| \`xml_defs\` | ${formatCount(stats.xmlDefs)} | ${formatDelta(stats.xmlDefs, previous?.stats.xmlDefs)} |`,
    `| \`lua_hooks\` | ${formatCount(stats.luaHooks)} | ${formatDelta(stats.luaHooks, previous?.stats.luaHooks)} |`,
    `| \`lua_globals\` | ${formatCount(stats.luaGlobals)} | ${formatDelta(stats.luaGlobals, previous?.stats.luaGlobals)} |`,
    `| \`harmony_patches\` | ${formatCount(stats.harmonyPatches)} | ${formatDelta(stats.harmonyPatches, previous?.stats.harmonyPatches)} |`,
    `| \`console_commands\` | ${formatCount(stats.consoleCommands)} | ${formatDelta(stats.consoleCommands, previous?.stats.consoleCommands)} |`,
    '',
  ]

  if (history.length > 0) {
    lines.push('## Snapshot History (recent 10)', '')
    lines.push('| Barotrauma | LuaCs | C# | `[Serialize]` | XML Defs | Hooks | Globals | Patches | Commands |')
    lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const h of history.slice(-10).reverse()) {
      lines.push(
        `| ${codeSpan(h.barotraumaCommit?.slice(0, 8))} (${h.barotraumaVersion ?? '?'}) | ${codeSpan(h.luacsCommit?.slice(0, 8))} (${h.luacsGameVersion ?? '?'}) | ${formatCount(h.stats.csharpSymbols)} | ${formatCount(h.stats.xmlSerializeProps)} | ${formatCount(h.stats.xmlDefs)} | ${formatCount(h.stats.luaHooks)} | ${formatCount(h.stats.luaGlobals)} | ${formatCount(h.stats.harmonyPatches)} | ${formatCount(h.stats.consoleCommands)} |`,
      )
    }
    lines.push('')
  }

  return lines.join('\n')
}

function renderReadmeStatusBlock(manifest: SourcesManifest, stats: IndexStats): string {
  const bt = manifest.repos.barotrauma
  const lc = manifest.repos.luacs
  const ct = manifest.repos.content
  return [
    '| Metric | Current Snapshot |',
    '| --- | --- |',
    `| Barotrauma | ${bt.exists ? `\`${bt.commit?.slice(0, 8) ?? '?'}\` (v${bt.gameVersion ?? '?'})` : 'not found'} |`,
    `| LuaCsForBarotraumaPlugin | ${lc.exists ? `\`${lc.commit?.slice(0, 8) ?? '?'}\` (game v${lc.gameVersion ?? '?'}, mod v${lc.modVersion ?? '?'})` : 'not found'} |`,
    `| Vanilla \`Content/\` XML | ${ct.exists ? `${formatCount(ct.fileCount ?? 0)} XML files` : 'optional (`BAROTRAUMA_CONTENT_DIR` unset)'} |`,
    `| Indexed Totals | ${formatCount(stats.csharpSymbols)} C# types · ${formatCount(stats.xmlSerializeProps)} \`[Serialize]\` props · ${formatCount(stats.xmlDefs)} XML defs · ${formatCount(stats.luaHooks)} Lua hooks · ${formatCount(stats.luaGlobals)} Lua bindings · ${formatCount(stats.harmonyPatches)} Harmony patches · ${formatCount(stats.consoleCommands)} commands |`,
  ].join('\n')
}

function renderReadmeToolsBlock(): string {
  const rows = [
    '| Tool | Category | Purpose |',
    '| --- | --- | --- |',
  ]
  for (const tool of TOOL_CATALOG) {
    rows.push(
      `| \`${tool.name}\` | ${escapeMdCell(tool.category)} | ${escapeMdCell(tool.description, 1000)} |`,
    )
  }
  return rows.join('\n')
}

function replaceManagedBlock(content: string, key: string, replacement: string): string {
  const startMarker = `<!-- AUTO-GENERATED:START:${key} -->`
  const endMarker = `<!-- AUTO-GENERATED:END:${key} -->`
  const startIdx = content.indexOf(startMarker)
  const endIdx = content.indexOf(endMarker)
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return content
  }
  const before = content.slice(0, startIdx + startMarker.length)
  const after = content.slice(endIdx)
  return `${before}\n${replacement}\n${after}`
}

function normalizeEol(text: string): string {
  return text.replace(/\r\n/g, '\n')
}

export async function generateDocs(
  config: BaroSageConfig,
  options: GenerateDocsOptions = {},
): Promise<GenerateDocsResult> {
  const check = options.check ?? false
  if (!existsSync(config.dbPath)) {
    throw new Error(
      `Index database not found at ${config.dbPath}. Run \`npm run index\` first.`,
    )
  }

  const db = openDatabase(config.dbPath, { readonly: true })
  try {
    const manifest = loadManifestForDocs(db, config)
    const stats = readStats(db)

    const existingHistory = readJsonFile<HistoryEntry[]>(config.historyPath) ?? []
    const currentSnapshot: HistoryEntry = {
      barotraumaCommit: manifest.repos.barotrauma.commit,
      barotraumaVersion: manifest.repos.barotrauma.gameVersion,
      luacsCommit: manifest.repos.luacs.commit,
      luacsGameVersion: manifest.repos.luacs.gameVersion,
      contentConfigured: manifest.repos.content.exists,
      stats: {
        csharpSymbols: stats.csharpSymbols,
        xmlSerializeProps: stats.xmlSerializeProps,
        xmlDefs: stats.xmlDefs,
        luaHooks: stats.luaHooks,
        luaGlobals: stats.luaGlobals,
        harmonyPatches: stats.harmonyPatches,
        consoleCommands: stats.consoleCommands,
      },
      recordedAt: manifest.generatedAt,
    }

    const lastHistory = existingHistory[existingHistory.length - 1]
    const historyChanged = !lastHistory || !sameSnapshot(lastHistory, currentSnapshot)
    const effectiveHistory = historyChanged
      ? [...existingHistory, currentSnapshot]
      : existingHistory

    const generatedDir = join(config.docsDir, 'generated')
    const targets = new Map<string, string>([
      [join(generatedDir, 'TOOLS.md'), renderToolsDoc(manifest)],
      [join(generatedDir, 'LUA_HOOKS.md'), renderLuaHooksDoc(db, manifest)],
      [join(generatedDir, 'LUA_GLOBALS.md'), renderLuaGlobalsDoc(db, manifest)],
      [join(generatedDir, 'HARMONY_PATCHES.md'), renderHarmonyPatchesDoc(db, manifest)],
      [join(generatedDir, 'XML_SCHEMA_CATALOG.md'), renderXmlSchemaDoc(db, manifest)],
      [join(generatedDir, 'CONSOLE_COMMANDS.md'), renderConsoleCommandsDoc(db, manifest)],
      [join(generatedDir, 'INDEX_REPORT.md'), renderIndexReportDoc(manifest, stats, effectiveHistory)],
    ])

    const readmePath = join(config.projectRoot, 'README.md')
    if (existsSync(readmePath)) {
      const currentReadme = readFileSync(readmePath, 'utf8')
      let nextReadme = replaceManagedBlock(
        currentReadme,
        'STATUS',
        renderReadmeStatusBlock(manifest, stats),
      )
      nextReadme = replaceManagedBlock(nextReadme, 'TOOLS', renderReadmeToolsBlock())
      targets.set(readmePath, nextReadme)
    }

    const updatedFiles: string[] = []
    const driftedFiles: string[] = []

    for (const [filePath, expectedContent] of targets) {
      const rel = relative(config.projectRoot, filePath).replaceAll('\\', '/')
      const existing = existsSync(filePath) ? readFileSync(filePath, 'utf8') : null
      const matches = existing !== null && normalizeEol(existing) === normalizeEol(expectedContent)
      if (!matches) {
        if (check) {
          driftedFiles.push(rel)
        } else {
          mkdirSync(dirname(filePath), { recursive: true })
          writeFileSync(filePath, expectedContent, 'utf8')
          updatedFiles.push(rel)
        }
      }
    }

    if (!check && historyChanged) {
      mkdirSync(dirname(config.historyPath), { recursive: true })
      writeFileSync(config.historyPath, `${JSON.stringify(effectiveHistory, null, 2)}\n`, 'utf8')
      updatedFiles.push(relative(config.projectRoot, config.historyPath).replaceAll('\\', '/'))
    }

    return { updatedFiles, driftedFiles, stats }
  } finally {
    db.close()
  }
}

if (import.meta.main) {
  const check = process.argv.slice(2).includes('--check')
  const config = loadConfig()
  const result = await generateDocs(config, { check })

  if (check) {
    if (result.driftedFiles.length > 0) {
      console.error('Generated docs are out of date:')
      for (const file of result.driftedFiles) {
        console.error(`  - ${file}`)
      }
      console.error('Run `npm run docs:update` to regenerate.')
      process.exit(1)
    }
    console.log('Generated docs are up to date.')
  } else if (result.updatedFiles.length === 0) {
    console.log('Generated docs already up to date (no changes written).')
  } else {
    console.log(`Updated ${result.updatedFiles.length} file(s):`)
    for (const file of result.updatedFiles) {
      console.log(`  - ${file}`)
    }
  }
}
