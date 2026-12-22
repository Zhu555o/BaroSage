import { existsSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import type { SandboxRootName } from '../types.ts'

export interface ScopedPath {
  root: SandboxRootName
  relativePath: string
}

export interface ResolvedScopedPath extends ScopedPath {
  fullPath: string
}

const KNOWN_ROOTS: readonly SandboxRootName[] = [
  'barotrauma',
  'luacs',
  'baromoddoc',
  'basebaroplugin',
  'content',
  'docs',
]

function isKnownRoot(name: string): name is SandboxRootName {
  return (KNOWN_ROOTS as readonly string[]).includes(name)
}

function normalizeForComparison(filePath: string): string {
  const normalized = filePath.replaceAll('/', sep)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

function realpathNearestExisting(targetPath: string): string {
  let current = resolve(targetPath)
  const missingParts: string[] = []

  while (!existsSync(current)) {
    const parent = dirname(current)
    if (parent === current) {
      return resolve(targetPath)
    }
    missingParts.unshift(relative(parent, current))
    current = parent
  }

  return resolve(realpathSync(current), ...missingParts)
}

function isInsideRoot(candidatePath: string, canonicalRoot: string): boolean {
  const candidateNorm = normalizeForComparison(candidatePath)
  const rootNorm = normalizeForComparison(canonicalRoot)
  const prefix = rootNorm.endsWith(sep) ? rootNorm : `${rootNorm}${sep}`
  return candidateNorm === rootNorm || candidateNorm.startsWith(prefix)
}

export class MultiRootSandbox {
  readonly #roots = new Map<SandboxRootName, string>()

  constructor(roots: Partial<Record<SandboxRootName, string | null | undefined>>) {
    for (const [name, rawPath] of Object.entries(roots)) {
      if (!isKnownRoot(name) || !rawPath) continue
      const resolved = resolve(rawPath)
      const canonical = existsSync(resolved) ? realpathSync(resolved) : resolved
      this.#roots.set(name, canonical)
    }
  }

  hasRoot(name: SandboxRootName): boolean {
    return this.#roots.has(name)
  }

  getRoot(name: SandboxRootName): string | null {
    return this.#roots.get(name) ?? null
  }

  listRoots(): SandboxRootName[] {
    return Array.from(this.#roots.keys())
  }

  /**
   * Parses scoped paths like:
   * - `barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs`
   * - `luacs:SharedProject/SharedSource/Plugin.cs`
   * - `baromoddoc:docs/ItemComponents/Reactor.md`
   * - `basebaroplugin:SharedProject/SharedSource/Plugin.cs`
   * - `barotrauma/Barotrauma/BarotraumaShared/...`
   * - `content:Items/Tools/tools.xml`
   * - `docs:generated/lua-hooks.md`
   */
  parseScopedPath(
    input: string,
    defaultRoot?: SandboxRootName,
  ): ScopedPath {
    if (input.includes('\0')) {
      throw new Error(`Invalid path containing null byte: "${input}"`)
    }

    const trimmed = input.trim()
    if (trimmed.length === 0) {
      if (defaultRoot && this.#roots.has(defaultRoot)) {
        return { root: defaultRoot, relativePath: '' }
      }
      throw new Error(
        `Missing sandbox root scope. Use one of: ${this.listRoots().map(r => `${r}:<path>`).join(', ')}.`,
      )
    }

    // Match `<scope>:<rest>` with >= 2 chars so Windows drive letters like `C:\...` are never misread as scopes.
    const colonMatch = trimmed.match(/^([a-z][a-z0-9_-]+):(.*)$/i)
    if (colonMatch) {
      const candidateRoot = colonMatch[1].toLowerCase()
      const rest = colonMatch[2].replace(/^[/\\]+/, '')
      if (!isKnownRoot(candidateRoot)) {
        throw new Error(
          `Unknown sandbox root "${colonMatch[1]}". Valid roots: ${KNOWN_ROOTS.join(', ')}.`,
        )
      }
      return { root: candidateRoot, relativePath: rest }
    }

    // Reject absolute OS paths (including drive-letter paths on Windows).
    if (isAbsolute(trimmed) || /^[a-zA-Z]:/.test(trimmed)) {
      throw new Error(
        `Path traversal detected: "${input}" is an absolute path.`,
      )
    }

    // Match `<scope>/<rest>` or exact `<scope>`.
    const slashNormalized = trimmed.replaceAll('\\', '/')
    const slashIdx = slashNormalized.indexOf('/')
    const firstSeg = (slashIdx === -1 ? slashNormalized : slashNormalized.slice(0, slashIdx)).toLowerCase()
    if (isKnownRoot(firstSeg) && (!defaultRoot || slashIdx === -1 || this.#roots.has(firstSeg))) {
      return {
        root: firstSeg,
        relativePath: slashIdx === -1 ? '' : slashNormalized.slice(slashIdx + 1),
      }
    }

    if (defaultRoot) {
      return { root: defaultRoot, relativePath: slashNormalized }
    }

    throw new Error(
      `Missing sandbox root scope for "${input}". Prefix with one of: ${this.listRoots().map(r => `${r}:`).join(', ')}.`,
    )
  }

  validateAndResolve(rootName: SandboxRootName, relativePath: string): string {
    const canonicalRoot = this.#roots.get(rootName)
    if (!canonicalRoot) {
      throw new Error(`Sandbox root "${rootName}" is not configured.`)
    }

    if (relativePath.includes('\0')) {
      throw new Error(`Invalid path containing null byte: "${relativePath}"`)
    }

    if (isAbsolute(relativePath) || /^[a-zA-Z]:/.test(relativePath)) {
      throw new Error(
        `Path traversal detected: "${relativePath}" attempts to escape "${rootName}" root.`,
      )
    }

    const joined = resolve(canonicalRoot, relativePath)
    if (!isInsideRoot(joined, canonicalRoot)) {
      throw new Error(
        `Path traversal detected: "${relativePath}" attempts to escape "${rootName}" root.`,
      )
    }

    // Also guard against symlink escapes pointing outside the root.
    const realTarget = realpathNearestExisting(joined)
    if (!isInsideRoot(realTarget, canonicalRoot)) {
      throw new Error(
        `Path traversal detected: "${relativePath}" resolves via symlink outside "${rootName}" root.`,
      )
    }

    return realTarget
  }

  resolveScoped(
    scopedPath: string,
    defaultRoot?: SandboxRootName,
  ): ResolvedScopedPath {
    const parsed = this.parseScopedPath(scopedPath, defaultRoot)
    const fullPath = this.validateAndResolve(parsed.root, parsed.relativePath)
    return { ...parsed, fullPath }
  }
}
