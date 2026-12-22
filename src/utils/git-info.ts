import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, isAbsolute, join, relative } from 'node:path'
import type { BaroSageConfig } from '../config.ts'
import type { RepoName, SourceRepoManifest, SourcesManifest } from '../types.ts'
import { sanitizeRemoteUrl } from './sanitize.ts'

function runGit(repoDir: string, args: string[]): string | null {
  try {
    const output = execFileSync('git', ['-C', repoDir, ...args], {
      encoding: 'utf8',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const trimmed = output.trim()
    return trimmed.length > 0 ? trimmed : null
  } catch {
    return null
  }
}

function readBarotraumaGameVersion(repoDir: string): string | null {
  const candidates = [
    join(repoDir, 'Barotrauma', 'BarotraumaClient', 'WindowsClient.csproj'),
    join(repoDir, 'Barotrauma', 'BarotraumaClient', 'LinuxClient.csproj'),
    join(repoDir, 'Barotrauma', 'BarotraumaServer', 'WindowsServer.csproj'),
    join(repoDir, 'Barotrauma', 'BarotraumaServer', 'LinuxServer.csproj'),
  ]

  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue
    const xml = readFileSync(candidate, 'utf8')
    const match = xml.match(/<Version>\s*([^<\s]+)\s*<\/Version>/i)
    if (match) return match[1]
  }

  return null
}

function readLuaCsVersions(
  repoDir: string,
): { gameVersion: string | null; modVersion: string | null } {
  const filelistCandidates = [
    join(repoDir, 'ContentPackageBuilder', 'filelist.xml'),
    join(repoDir, 'filelist.xml'),
  ]

  for (const candidate of filelistCandidates) {
    if (!existsSync(candidate)) continue
    const xml = readFileSync(candidate, 'utf8')
    const gameMatch = xml.match(/\bgameversion\s*=\s*"([^"]+)"/i)
    const modMatch = xml.match(/\bmodversion\s*=\s*"([^"]+)"/i)
    return {
      gameVersion: gameMatch?.[1] ?? null,
      modVersion: modMatch?.[1] ?? null,
    }
  }

  return { gameVersion: null, modVersion: null }
}

function countXmlFilesQuick(dir: string): number {
  let count = 0
  const stack = [dir]
  while (stack.length > 0) {
    const current = stack.pop()!
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const full = join(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(full)
      } else if (entry.name.toLowerCase().endsWith('.xml')) {
        count += 1
      }
    }
  }
  return count
}

function toPortablePath(repoDir: string | null, projectRoot?: string): string {
  if (!repoDir) return ''
  if (projectRoot) {
    const rel = relative(projectRoot, repoDir)
    if (rel && !isAbsolute(rel) && !/^[a-zA-Z]:/.test(rel)) {
      return rel.replaceAll('\\', '/')
    }
    if (rel === '') return '.'
  }
  return basename(repoDir)
}

export function inspectRepo(
  name: RepoName,
  repoDir: string | null,
  projectRoot?: string,
): SourceRepoManifest {
  const portablePath = toPortablePath(repoDir, projectRoot)

  if (!repoDir || !existsSync(repoDir)) {
    return {
      name,
      path: portablePath,
      exists: false,
      remoteUrl: null,
      branch: null,
      commit: null,
      commitDate: null,
      commitSubject: null,
      gameVersion: null,
      modVersion: null,
    }
  }

  if (name === 'content') {
    return {
      name,
      path: portablePath,
      exists: true,
      remoteUrl: null,
      branch: null,
      commit: null,
      commitDate: null,
      commitSubject: null,
      gameVersion: null,
      modVersion: null,
      fileCount: countXmlFilesQuick(repoDir),
    }
  }

  const rawRemoteUrl = runGit(repoDir, ['remote', 'get-url', 'origin'])
  const remoteUrl = rawRemoteUrl ? sanitizeRemoteUrl(rawRemoteUrl) : null
  const branch = runGit(repoDir, ['rev-parse', '--abbrev-ref', 'HEAD'])
  const commit = runGit(repoDir, ['rev-parse', 'HEAD'])
  const commitDate = runGit(repoDir, ['log', '-1', '--format=%cI'])
  const commitSubject = runGit(repoDir, ['log', '-1', '--format=%s'])

  let gameVersion: string | null = null
  let modVersion: string | null = null

  if (name === 'barotrauma') {
    gameVersion = readBarotraumaGameVersion(repoDir)
  } else if (name === 'luacs') {
    const versions = readLuaCsVersions(repoDir)
    gameVersion = versions.gameVersion
    modVersion = versions.modVersion
  }

  return {
    name,
    path: portablePath,
    exists: true,
    remoteUrl,
    branch,
    commit,
    commitDate,
    commitSubject,
    gameVersion,
    modVersion,
  }
}

export function collectSourcesManifest(config: BaroSageConfig): SourcesManifest {
  return {
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    repos: {
      barotrauma: inspectRepo('barotrauma', config.barotraumaRepoDir, config.projectRoot),
      luacs: inspectRepo('luacs', config.luacsRepoDir, config.projectRoot),
      baromoddoc: inspectRepo('baromoddoc', config.baroModDocRepoDir, config.projectRoot),
      basebaroplugin: inspectRepo('basebaroplugin', config.baseBaroPluginRepoDir, config.projectRoot),
      content: inspectRepo('content', config.barotraumaContentDir, config.projectRoot),
    },
  }
}
