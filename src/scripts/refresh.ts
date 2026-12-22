import { loadConfig } from '../config.ts'
import { formatCount, formatDuration } from '../utils/format.ts'
import { buildIndex } from './build-index.ts'
import { generateDocs } from './generate-docs.ts'
import { syncSources } from './sync-sources.ts'

if (import.meta.main) {
  const args = new Set(process.argv.slice(2))
  const pull = args.has('--pull')
  const skipSync = args.has('--skip-sync')
  const check = args.has('--check')

  const startedAt = performance.now()
  const config = loadConfig()

  if (check) {
    const syncRes = await syncSources(config, { checkOnly: true })
    const docsRes = await generateDocs(config, { check: true })

    if (syncRes.changed) {
      console.error('Upstream source changes detected:')
      for (const change of syncRes.changes) console.error(`  - ${change}`)
    }
    if (docsRes.driftedFiles.length > 0) {
      console.error('Generated docs drifted:')
      for (const file of docsRes.driftedFiles) console.error(`  - ${file}`)
    }

    if (syncRes.changed || docsRes.driftedFiles.length > 0) {
      console.error('Run `npm run refresh` (or `npm run refresh -- --pull`) to update.')
      process.exit(1)
    }

    console.log('Sources manifest and generated docs are up to date.')
    process.exit(0)
  }

  if (!skipSync) {
    const syncRes = await syncSources(config, { pull })
    for (const warning of syncRes.warnings) {
      console.error(`WARN: ${warning}`)
    }
    if (syncRes.changed) {
      console.log('Sources manifest updated:')
      for (const change of syncRes.changes) console.log(`  - ${change}`)
    } else {
      console.log('Sources manifest already matches local repos.')
    }
  }

  const stats = await buildIndex(config)
  console.log(
    `Indexed: ${formatCount(stats.csharpSymbols)} C# types, ` +
      `${formatCount(stats.xmlSerializeProps)} [Serialize] props, ` +
      `${formatCount(stats.xmlDefs)} XML defs, ` +
      `${formatCount(stats.luaHooks)} Lua hooks, ` +
      `${formatCount(stats.luaGlobals)} Lua bindings, ` +
      `${formatCount(stats.harmonyPatches)} Harmony patches, ` +
      `${formatCount(stats.consoleCommands)} console commands, ` +
      `${formatCount(stats.modDocs)} mod docs`,
  )

  const docsRes = await generateDocs(config, { check: false })
  console.log(
    `Docs: ${docsRes.updatedFiles.length > 0 ? `updated ${docsRes.updatedFiles.length} file(s)` : 'already up to date'} ` +
      `(${formatDuration(performance.now() - startedAt)})`,
  )
}
