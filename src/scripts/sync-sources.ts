import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { loadConfig, type BaroSageConfig } from '../config.ts'
import type { RepoName, SourceRepoManifest, SourcesManifest } from '../types.ts'
import { collectSourcesManifest } from '../utils/git-info.ts'
import { sanitizeText } from '../utils/sanitize.ts'

export interface SyncSourcesOptions {
  pull?: boolean
  checkOnly?: boolean
}

export interface SyncSourcesResult {
  manifest: SourcesManifest
  previousManifest: SourcesManifest | null
  changed: boolean
  changes: string[]
  warnings: string[]
}

function readPreviousManifest(manifestPath: string): SourcesManifest | null {
  if (!existsSync(manifestPath)) return null
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as SourcesManifest
  } catch {
    return null
  }
}

function isWorkingTreeClean(repoDir: string): boolean | null {
  try {
    const out = execFileSync(
      'git',
      ['-C', repoDir, 'status', '--porcelain', '--ignore-submodules=all'],
      {
        encoding: 'utf8',
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    )
    return out.trim().length === 0
  } catch {
    return null
  }
}

function pullRepoFastForward(
  name: RepoName,
  repoDir: string,
  config: BaroSageConfig,
  warnings: string[],
): string | null {
  const roots = [
    { path: repoDir, label: `${name}` },
    { path: config.projectRoot, label: '.' },
  ]
  if (!existsSync(repoDir)) {
    warnings.push(`[${name}] Directory not found (skipped pull)`)
    return null
  }

  const clean = isWorkingTreeClean(repoDir)
  if (clean === null) {
    warnings.push(`[${name}] Not a readable git repository (skipped pull)`)
    return null
  }
  if (!clean) {
    warnings.push(
      `[${name}] Working tree has uncommitted changes; skipped \`git pull --ff-only\` to protect local edits.`,
    )
    return null
  }

  try {
    const out = execFileSync(
      'git',
      ['-C', repoDir, 'pull', '--ff-only', '--no-recurse-submodules'],
      {
        encoding: 'utf8',
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )
    return sanitizeText(out.trim(), roots) || 'Already up to date.'
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message.split(/\r?\n/)[0] : String(error)
    warnings.push(
      `[${name}] \`git pull --ff-only\` failed (offline or diverged?): ${sanitizeText(rawMsg, roots)}`,
    )
    return null
  }
}

function diffRepo(
  prev: SourceRepoManifest | undefined,
  next: SourceRepoManifest,
): string[] {
  const diffs: string[] = []
  if (!prev) {
    diffs.push(`[${next.name}] Initial manifest entry (exists=${next.exists}, commit=${next.commit?.slice(0, 8) ?? 'none'})`)
    return diffs
  }
  if (prev.exists !== next.exists) {
    diffs.push(`[${next.name}] exists: ${prev.exists} -> ${next.exists}`)
  }
  if (prev.commit !== next.commit) {
    diffs.push(
      `[${next.name}] commit: ${prev.commit?.slice(0, 8) ?? 'none'} -> ${next.commit?.slice(0, 8) ?? 'none'}`,
    )
  }
  if (prev.branch !== next.branch) {
    diffs.push(`[${next.name}] branch: ${prev.branch ?? 'none'} -> ${next.branch ?? 'none'}`)
  }
  if (prev.gameVersion !== next.gameVersion) {
    diffs.push(
      `[${next.name}] gameVersion: ${prev.gameVersion ?? 'none'} -> ${next.gameVersion ?? 'none'}`,
    )
  }
  if (prev.modVersion !== next.modVersion) {
    diffs.push(
      `[${next.name}] modVersion: ${prev.modVersion ?? 'none'} -> ${next.modVersion ?? 'none'}`,
    )
  }
  if (next.name === 'content' && prev.fileCount !== next.fileCount) {
    diffs.push(`[content] xml fileCount: ${prev.fileCount ?? 0} -> ${next.fileCount ?? 0}`)
  }
  return diffs
}

export async function syncSources(
  config: BaroSageConfig,
  options: SyncSourcesOptions = {},
): Promise<SyncSourcesResult> {
  const pull = options.pull ?? false
  const checkOnly = options.checkOnly ?? false
  const warnings: string[] = []

  if (pull && !checkOnly) {
    pullRepoFastForward('barotrauma', config.barotraumaRepoDir, config, warnings)
    pullRepoFastForward('luacs', config.luacsRepoDir, config, warnings)
    pullRepoFastForward('baromoddoc', config.baroModDocRepoDir, config, warnings)
    pullRepoFastForward('basebaroplugin', config.baseBaroPluginRepoDir, config, warnings)
  }

  const previousManifest = readPreviousManifest(config.manifestPath)
  const manifest = collectSourcesManifest(config)
  const changes: string[] = []

  for (const name of ['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content'] as const) {
    changes.push(...diffRepo(previousManifest?.repos[name], manifest.repos[name]))
  }

  const changed = changes.length > 0

  if (!checkOnly) {
    // Preserve prior generatedAt when nothing changed so manifest stays clean in git diffs.
    if (!changed && previousManifest?.generatedAt) {
      manifest.generatedAt = previousManifest.generatedAt
    }
    mkdirSync(dirname(config.manifestPath), { recursive: true })
    writeFileSync(config.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  }

  return {
    manifest,
    previousManifest,
    changed,
    changes,
    warnings,
  }
}

if (import.meta.main) {
  const args = new Set(process.argv.slice(2))
  const pull = args.has('--pull')
  const checkOnly = args.has('--check')
  const asJson = args.has('--json')

  const config = loadConfig()
  const result = await syncSources(config, { pull, checkOnly })

  if (asJson) {
    console.log(JSON.stringify(result, null, 2))
  } else {
    for (const warning of result.warnings) {
      console.error(`WARN: ${warning}`)
    }
    if (result.changed) {
      console.log(checkOnly ? 'Upstream changes detected:' : 'Sources manifest updated:')
      for (const change of result.changes) {
        console.log(`  - ${change}`)
      }
    } else {
      console.log('All sources match data/sources-manifest.json.')
    }
    for (const name of ['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content'] as const) {
      const repo = result.manifest.repos[name]
      if (!repo.exists) {
        console.log(`  ${name}: not configured / missing`)
      } else if (name === 'content') {
        console.log(`  content: ${repo.fileCount ?? 0} XML files (${repo.path})`)
      } else {
        const versionSuffix = repo.gameVersion ? ` (gameVersion=${repo.gameVersion})` : ''
        console.log(`  ${name}: ${repo.branch ?? '?'} @ ${repo.commit?.slice(0, 8) ?? '?'}${versionSuffix}`)
      }
    }
  }

  if (checkOnly && result.changed) {
    process.exit(2)
  }
}
