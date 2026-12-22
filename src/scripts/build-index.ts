import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { loadConfig, type BaroSageConfig } from '../config.ts'
import { atomicBuildDatabase, SCHEMA_VERSION, setMeta } from '../db/schema.ts'
import { indexCSharp } from '../indexers/index-csharp.ts'
import { indexLuaCs } from '../indexers/index-luacs.ts'
import { indexModDocs } from '../indexers/index-mod-docs.ts'
import { indexXmlDefs } from '../indexers/index-xml-defs.ts'
import type { IndexStats } from '../types.ts'
import { formatCount, formatDuration } from '../utils/format.ts'
import { collectSourcesManifest } from '../utils/git-info.ts'

function countTable(db: DatabaseSync, tableName: string): number {
  const row = db
    .prepare(`SELECT COUNT(*) AS count FROM ${tableName}`)
    .get() as { count: number } | undefined
  return row?.count ?? 0
}

export async function buildIndex(config?: BaroSageConfig): Promise<IndexStats> {
  const cfg = config ?? loadConfig()
  const startedAt = performance.now()
  const manifest = collectSourcesManifest(cfg)

  let stats: IndexStats = {
    generatedAt: new Date().toISOString(),
    csharpSymbols: 0,
    xmlSerializeProps: 0,
    xmlDefs: 0,
    luaHooks: 0,
    luaGlobals: 0,
    harmonyPatches: 0,
    consoleCommands: 0,
    modDocs: 0,
  }

  await atomicBuildDatabase(cfg.dbPath, async db => {
    const csStart = performance.now()
    const csResult = await indexCSharp(db, cfg)
    const csElapsed = performance.now() - csStart

    const xmlStart = performance.now()
    const xmlResult = await indexXmlDefs(db, cfg)
    const xmlElapsed = performance.now() - xmlStart

    const luaStart = performance.now()
    const luaResult = await indexLuaCs(db, cfg)
    const luaElapsed = performance.now() - luaStart

    const modDocsStart = performance.now()
    const modDocsResult = await indexModDocs(db, cfg)
    const modDocsElapsed = performance.now() - modDocsStart

    stats = {
      generatedAt: new Date().toISOString(),
      csharpSymbols: countTable(db, 'csharp_symbols'),
      xmlSerializeProps: countTable(db, 'xml_serialize_props'),
      xmlDefs: countTable(db, 'xml_defs'),
      luaHooks: countTable(db, 'lua_hooks'),
      luaGlobals: countTable(db, 'lua_globals'),
      harmonyPatches: countTable(db, 'harmony_patches'),
      consoleCommands: countTable(db, 'console_commands'),
      modDocs: countTable(db, 'mod_docs'),
    }

    setMeta(db, 'schema_version', SCHEMA_VERSION)
    setMeta(db, 'indexed_at', stats.generatedAt)
    setMeta(db, 'sources_manifest_json', JSON.stringify(manifest))
    setMeta(db, 'stats_json', JSON.stringify(stats))
    setMeta(db, 'barotrauma_commit', manifest.repos.barotrauma.commit ?? '')
    setMeta(db, 'barotrauma_version', manifest.repos.barotrauma.gameVersion ?? '')
    setMeta(db, 'luacs_commit', manifest.repos.luacs.commit ?? '')
    setMeta(db, 'luacs_game_version', manifest.repos.luacs.gameVersion ?? '')
    setMeta(db, 'baromoddoc_commit', manifest.repos.baromoddoc.commit ?? '')
    setMeta(db, 'basebaroplugin_commit', manifest.repos.basebaroplugin.commit ?? '')
    setMeta(db, 'content_configured', String(xmlResult.contentConfigured))
    setMeta(
      db,
      'timings_json',
      JSON.stringify({
        csharpMs: Math.round(csElapsed),
        xmlMs: Math.round(xmlElapsed),
        luacsMs: Math.round(luaElapsed),
        modDocsMs: Math.round(modDocsElapsed),
        totalMs: Math.round(performance.now() - startedAt),
      }),
    )

    console.error(
      `[build-index] C#: ${formatCount(csResult.csharpSymbols)} symbols, ${formatCount(csResult.xmlSerializeProps)} [Serialize] props, ${formatCount(csResult.barotraumaCommands)} commands (${formatDuration(csElapsed)})`,
    )
    console.error(
      `[build-index] XML: ${formatCount(xmlResult.xmlDefs)} defs, contentConfigured=${xmlResult.contentConfigured} (${formatDuration(xmlElapsed)})`,
    )
    console.error(
      `[build-index] LuaCs: ${formatCount(luaResult.luaHooks)} hooks, ${formatCount(luaResult.luaGlobals)} globals, ${formatCount(luaResult.harmonyPatches)} patches, ${formatCount(luaResult.luacsCommands)} commands (${formatDuration(luaElapsed)})`,
    )
    console.error(
      `[build-index] ModDocs: ${formatCount(modDocsResult.modDocs)} pages (${formatDuration(modDocsElapsed)})`,
    )
  })

  if (!existsSync(cfg.manifestPath)) {
    mkdirSync(dirname(cfg.manifestPath), { recursive: true })
    writeFileSync(cfg.manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  }

  return stats
}

const isCli =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isCli) {
  const start = performance.now()
  buildIndex()
    .then(stats => {
      const elapsed = performance.now() - start
      console.error('')
      console.error(`BaroSage index built in ${formatDuration(elapsed)}:`)
      console.error(`  csharp_symbols:      ${formatCount(stats.csharpSymbols)}`)
      console.error(`  xml_serialize_props: ${formatCount(stats.xmlSerializeProps)}`)
      console.error(`  xml_defs:            ${formatCount(stats.xmlDefs)}`)
      console.error(`  lua_hooks:           ${formatCount(stats.luaHooks)}`)
      console.error(`  lua_globals:         ${formatCount(stats.luaGlobals)}`)
      console.error(`  harmony_patches:     ${formatCount(stats.harmonyPatches)}`)
      console.error(`  console_commands:    ${formatCount(stats.consoleCommands)}`)
      console.error(`  mod_docs:            ${formatCount(stats.modDocs)}`)
    })
    .catch(err => {
      console.error('[build-index] Failed:', err instanceof Error ? err.stack ?? err.message : String(err))
      process.exitCode = 1
    })
}
