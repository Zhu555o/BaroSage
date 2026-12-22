import { resolve } from 'node:path'

export interface BaroSageConfig {
  projectRoot: string
  barotraumaRepoDir: string
  luacsRepoDir: string
  baroModDocRepoDir: string
  baseBaroPluginRepoDir: string
  barotraumaContentDir: string | null
  dataDir: string
  dbPath: string
  manifestPath: string
  historyPath: string
  docsDir: string
  host: string
  port: number
}

export interface BaroSageConfigOverrides {
  projectRoot?: string
  barotraumaRepoDir?: string
  luacsRepoDir?: string
  baroModDocRepoDir?: string
  baseBaroPluginRepoDir?: string
  barotraumaContentDir?: string | null
  dataDir?: string
  dbPath?: string
  manifestPath?: string
  historyPath?: string
  docsDir?: string
  host?: string
  port?: number
}

export const DEFAULT_PROJECT_ROOT = resolve(import.meta.dirname, '..')

function resolveOptionalPath(baseDir: string, value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? resolve(baseDir, trimmed) : null
}

function parsePort(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return fallback
  }
  return parsed
}

export function loadConfig(overrides: BaroSageConfigOverrides = {}): BaroSageConfig {
  const projectRoot = resolve(overrides.projectRoot ?? DEFAULT_PROJECT_ROOT)

  const barotraumaRepoDir = resolve(
    projectRoot,
    overrides.barotraumaRepoDir ?? process.env.BAROTRAUMA_REPO_DIR ?? '../Barotrauma',
  )
  const luacsRepoDir = resolve(
    projectRoot,
    overrides.luacsRepoDir ?? process.env.LUACS_REPO_DIR ?? '../LuaCsForBarotraumaPlugin',
  )
  const baroModDocRepoDir = resolve(
    projectRoot,
    overrides.baroModDocRepoDir ?? process.env.BAROMODDOC_REPO_DIR ?? '../BaroModDoc',
  )
  const baseBaroPluginRepoDir = resolve(
    projectRoot,
    overrides.baseBaroPluginRepoDir ?? process.env.BASEBAROPLUGIN_REPO_DIR ?? '../BaseBaroPlugin',
  )
  const barotraumaContentDir =
    overrides.barotraumaContentDir !== undefined
      ? resolveOptionalPath(projectRoot, overrides.barotraumaContentDir)
      : resolveOptionalPath(projectRoot, process.env.BAROTRAUMA_CONTENT_DIR)

  const dataDir = resolve(
    projectRoot,
    overrides.dataDir ?? process.env.BAROSAGE_DATA_DIR ?? './data',
  )
  const dbPath = resolve(dataDir, overrides.dbPath ?? 'index.db')
  const manifestPath = resolve(dataDir, overrides.manifestPath ?? 'sources-manifest.json')
  const historyPath = resolve(dataDir, overrides.historyPath ?? 'history.json')
  const docsDir = resolve(
    projectRoot,
    overrides.docsDir ?? process.env.BAROSAGE_DOCS_DIR ?? './docs',
  )

  const host = (overrides.host ?? process.env.HOST ?? '127.0.0.1').trim() || '127.0.0.1'
  const port = overrides.port ?? parsePort(process.env.PORT, 3456)

  return {
    projectRoot,
    barotraumaRepoDir,
    luacsRepoDir,
    baroModDocRepoDir,
    baseBaroPluginRepoDir,
    barotraumaContentDir,
    dataDir,
    dbPath,
    manifestPath,
    historyPath,
    docsDir,
    host,
    port,
  }
}
