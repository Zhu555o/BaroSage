import { existsSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import type { BaroSageConfig } from '../config.ts'
import { getMeta } from '../db/schema.ts'
import type { RepoName, SourceRepoManifest, SourcesManifest } from '../types.ts'
import { formatCount } from '../utils/format.ts'
import { collectSourcesManifest } from '../utils/git-info.ts'
import { textResponse, type McpToolResponse } from '../utils/mcp-response.ts'
import { toSafeDisplayPath } from '../utils/sanitize.ts'

export const getIndexStatusInputSchema = z.object({})

export interface RepoStatusComparison {
  repo: RepoName
  path: string
  existsOnDisk: boolean
  indexedCommit: string | null
  currentCommit: string | null
  indexedVersion: string | null
  currentVersion: string | null
  modVersion: string | null
  fileCount?: number
  stale: boolean
  note?: string
}

export interface IndexStatusReport {
  databasePath: string
  databaseExists: boolean
  schemaVersion: string | null
  indexedAt: string | null
  contentConfigured: boolean
  contentDir: string | null
  counts: {
    csharpSymbols: number
    xmlSerializeProps: number
    xmlDefs: number
    luaHooks: number
    luaGlobals: number
    harmonyPatches: number
    consoleCommands: number
    modDocs: number
  }
  repos: RepoStatusComparison[]
  overallStatus: 'up-to-date' | 'stale' | 'missing'
  refreshHint: string
}

function countTable(db: DatabaseSync, tableName: string): number {
  try {
    const row = db.prepare(`SELECT COUNT(*) AS count FROM ${tableName}`).get() as
      | { count: number }
      | undefined
    return Number(row?.count ?? 0)
  } catch {
    return 0
  }
}

function parseIndexedManifest(db: DatabaseSync): SourcesManifest | null {
  const raw = getMeta(db, 'sources_manifest_json')
  if (!raw) return null
  try {
    return JSON.parse(raw) as SourcesManifest
  } catch {
    return null
  }
}

function shortCommit(commit: string | null): string {
  return commit ? commit.slice(0, 8) : 'none'
}

export function collectIndexStatus(
  db: DatabaseSync | null,
  config: BaroSageConfig,
): IndexStatusReport {
  const databaseExists = db !== null || existsSync(config.dbPath)
  const liveManifest = collectSourcesManifest(config)
  const safeDbPath = toSafeDisplayPath(config.dbPath, config.projectRoot, 'index.db')
  const safeContentDir = config.barotraumaContentDir
    ? toSafeDisplayPath(
        config.barotraumaContentDir,
        config.projectRoot,
        '(external BAROTRAUMA_CONTENT_DIR)',
      )
    : null

  if (!db) {
    return {
      databasePath: safeDbPath,
      databaseExists,
      schemaVersion: null,
      indexedAt: null,
      contentConfigured: config.barotraumaContentDir !== null && existsSync(config.barotraumaContentDir),
      contentDir: safeContentDir,
      counts: {
        csharpSymbols: 0,
        xmlSerializeProps: 0,
        xmlDefs: 0,
        luaHooks: 0,
        luaGlobals: 0,
        harmonyPatches: 0,
        consoleCommands: 0,
        modDocs: 0,
      },
      repos: (['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content'] as const).map(repo => {
        const live: SourceRepoManifest = liveManifest.repos[repo]
        return {
          repo,
          path: live.path,
          existsOnDisk: live.exists,
          indexedCommit: null,
          currentCommit: live.commit,
          indexedVersion: null,
          currentVersion: live.gameVersion,
          modVersion: live.modVersion,
          fileCount: live.fileCount,
          stale: repo !== 'content' || live.exists,
          note: 'Index database not built yet',
        }
      }),
      overallStatus: 'missing',
      refreshHint: 'Run `npm run refresh` (or `npm run index && npm run docs:update`) to build data/index.db.',
    }
  }

  const indexedManifest = parseIndexedManifest(db)
  const indexedAt = getMeta(db, 'indexed_at')
  const schemaVersion = getMeta(db, 'schema_version')
  const metaBtCommit = getMeta(db, 'barotrauma_commit')
  const metaBtVersion = getMeta(db, 'barotrauma_version')
  const metaLuacsCommit = getMeta(db, 'luacs_commit')
  const metaLuacsVersion = getMeta(db, 'luacs_game_version')
  const metaModDocCommit = getMeta(db, 'baromoddoc_commit')
  const metaBasePluginCommit = getMeta(db, 'basebaroplugin_commit')
  const metaContentConfigured = getMeta(db, 'content_configured')

  const counts = {
    csharpSymbols: countTable(db, 'csharp_symbols'),
    xmlSerializeProps: countTable(db, 'xml_serialize_props'),
    xmlDefs: countTable(db, 'xml_defs'),
    luaHooks: countTable(db, 'lua_hooks'),
    luaGlobals: countTable(db, 'lua_globals'),
    harmonyPatches: countTable(db, 'harmony_patches'),
    consoleCommands: countTable(db, 'console_commands'),
    modDocs: countTable(db, 'mod_docs'),
  }

  const liveContentConfigured =
    config.barotraumaContentDir !== null && existsSync(config.barotraumaContentDir)

  const repos: RepoStatusComparison[] = (
    ['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content'] as const
  ).map(repo => {
    const live = liveManifest.repos[repo]
    const indexedRepo = indexedManifest?.repos?.[repo]

    if (repo === 'content') {
      const wasConfigured = metaContentConfigured === 'true' || indexedRepo?.exists === true
      const stale = wasConfigured !== liveContentConfigured
      const note = !config.barotraumaContentDir
        ? 'Not configured (set BAROTRAUMA_CONTENT_DIR to index vanilla XML Content/)'
        : !live.exists
          ? `Configured BAROTRAUMA_CONTENT_DIR path does not exist: ${safeContentDir}`
          : stale
            ? 'BAROTRAUMA_CONTENT_DIR availability changed since last index'
            : undefined
      return {
        repo,
        path: safeContentDir ?? '',
        existsOnDisk: live.exists,
        indexedCommit: null,
        currentCommit: null,
        indexedVersion: null,
        currentVersion: null,
        modVersion: null,
        fileCount: live.fileCount,
        stale,
        note,
      }
    }

    const fallbackMetaCommit =
      repo === 'barotrauma'
        ? metaBtCommit
        : repo === 'luacs'
          ? metaLuacsCommit
          : repo === 'baromoddoc'
            ? metaModDocCommit
            : metaBasePluginCommit
    const indexedCommit = indexedRepo?.commit ?? fallbackMetaCommit
    const indexedVersion =
      indexedRepo?.gameVersion ??
      (repo === 'barotrauma' ? metaBtVersion : repo === 'luacs' ? metaLuacsVersion : null)
    const stale =
      (live.exists && !indexedCommit) ||
      (indexedCommit !== null && live.commit !== null && indexedCommit !== live.commit)
    const note = !live.exists
      ? `Repository directory for "${repo}" is missing`
      : !indexedCommit
        ? 'Commit SHA not recorded in index metadata'
        : stale
          ? `Local HEAD moved from ${shortCommit(indexedCommit)} to ${shortCommit(live.commit)}`
          : undefined

    return {
      repo,
      path: live.path,
      existsOnDisk: live.exists,
      indexedCommit,
      currentCommit: live.commit,
      indexedVersion,
      currentVersion: live.gameVersion,
      modVersion: live.modVersion,
      stale,
      note,
    }
  })

  const anyStale = repos.some(r => r.stale)
  const overallStatus = anyStale ? 'stale' : 'up-to-date'
  const refreshHint = anyStale
    ? 'Index is stale. Run `npm run refresh` (or `npm run refresh -- --pull` to fast-forward upstream repos first).'
    : 'Index is up to date. Run `npm run refresh -- --pull` when upstream Barotrauma or LuaCs updates.'

  return {
    databasePath: safeDbPath,
    databaseExists: true,
    schemaVersion,
    indexedAt,
    contentConfigured: liveContentConfigured,
    contentDir: safeContentDir,
    counts,
    repos,
    overallStatus,
    refreshHint,
  }
}

export function getIndexStatusImpl(
  db: DatabaseSync | null,
  config: BaroSageConfig,
): McpToolResponse {
  const status = collectIndexStatus(db, config)
  const lines: string[] = [
    `BaroSage Index Status: ${status.overallStatus.toUpperCase()}`,
    `Database: ${status.databasePath}${status.databaseExists ? '' : ' (missing)'}`,
    `Indexed At: ${status.indexedAt ?? 'never'}`,
    `Schema Version: ${status.schemaVersion ?? 'unknown'}`,
    '',
    'Indexed Table Counts:',
    `  csharp_symbols:      ${formatCount(status.counts.csharpSymbols)}`,
    `  xml_serialize_props: ${formatCount(status.counts.xmlSerializeProps)}`,
    `  xml_defs:            ${formatCount(status.counts.xmlDefs)}`,
    `  lua_hooks:           ${formatCount(status.counts.luaHooks)}`,
    `  lua_globals:         ${formatCount(status.counts.luaGlobals)}`,
    `  harmony_patches:     ${formatCount(status.counts.harmonyPatches)}`,
    `  console_commands:    ${formatCount(status.counts.consoleCommands)}`,
    `  mod_docs:            ${formatCount(status.counts.modDocs)}`,
    '',
    'Source Repositories:',
  ]

  for (const r of status.repos) {
    const state = r.stale ? 'STALE' : r.existsOnDisk ? 'OK' : 'NOT CONFIGURED'
    if (r.repo === 'content') {
      lines.push(
        `  content [${state}]: ${r.path || '(unset)'}${r.fileCount !== undefined ? ` (${formatCount(r.fileCount)} XML files)` : ''}`,
      )
    } else {
      const ver = r.currentVersion ?? r.indexedVersion ?? 'unknown'
      const modVer = r.modVersion ? ` / mod ${r.modVersion}` : ''
      lines.push(
        `  ${r.repo} [${state}]: indexed=${shortCommit(r.indexedCommit)}, head=${shortCommit(r.currentCommit)}, gameVersion=${ver}${modVer}`,
      )
    }
    if (r.note) {
      lines.push(`    -> ${r.note}`)
    }
  }

  lines.push('', `Refresh: ${status.refreshHint}`)
  return textResponse(lines.join('\n'))
}

export function registerGetIndexStatusTool(
  server: McpServer,
  getDb: () => DatabaseSync | null,
  config: BaroSageConfig,
): void {
  server.registerTool(
    'get_index_status',
    {
      title: 'Get Index Status',
      description:
        'Inspect SQLite index metadata, live table counts, and staleness against local git HEADs.',
      inputSchema: getIndexStatusInputSchema,
    },
    async () => {
      const r = getIndexStatusImpl(getDb(), config)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
