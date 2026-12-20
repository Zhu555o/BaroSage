import { isAbsolute, relative, resolve } from 'node:path'

export interface SensitiveRoot {
  path?: string | null
  label: string
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Strips embedded credentials (`username`/`password`) and any trailing `.git` suffix
 * from HTTP(S)/SSH/Git remote URLs while keeping standard SCP-style `git@host:org/repo` syntax intact.
 */
export function sanitizeRemoteUrl(url: string): string {
  const trimmed = url.trim()
  if (trimmed.length === 0) return ''

  // Handle standard URLs with a scheme (https://, http://, ssh://, git://, etc.).
  if (trimmed.includes('://')) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.username || parsed.password) {
        parsed.username = ''
        parsed.password = ''
      }
      const rebuilt = parsed.toString()
      const withoutSlash =
        !trimmed.endsWith('/') && rebuilt.endsWith('/') ? rebuilt.slice(0, -1) : rebuilt
      return withoutSlash.replace(/\.git$/i, '')
    } catch {
      // Fallback for malformed URLs containing embedded credentials.
      return trimmed.replace(/:\/\/[^/@\s]+@/g, '://[REDACTED]@').replace(/\.git$/i, '')
    }
  }

  // Handle malformed SCP-style URLs containing `user:pass@host:path` while preserving `git@host:org/repo`.
  const scp = /^[^:@/\s]+:[^@/\s]+@[^/\s]+:/.test(trimmed)
    ? trimmed.replace(/^([^:@/\s]+):[^@/\s]+@/, '$1@')
    : trimmed

  return scp.replace(/\.git$/i, '')
}

/**
 * Redacts embedded credentials, GitHub/Bearer tokens, and optionally replaces
 * host OS root path prefixes with safe symbolic labels.
 */
export function sanitizeText(
  text: string,
  sensitiveRoots: ReadonlyArray<SensitiveRoot> = [],
): string {
  let result = text

  // Redact scheme URL credentials (`https://user:pass@...` and token-only GitHub URLs).
  result = result.replace(/:\/\/[^/\s:@]+:[^/\s@]*@/g, '://[REDACTED]@')
  result = result.replace(
    /:\/\/(?:gh[pousr]|github_pat)_[A-Za-z0-9_]+@/gi,
    '://[REDACTED]@',
  )

  // Redact GitHub PATs / OAuth tokens and Authorization Bearer tokens.
  result = result.replace(
    /\b(?:gh[pousr]|github_pat)_[A-Za-z0-9_]{10,}\b/g,
    '[REDACTED]',
  )
  result = result.replace(/\b(Bearer)\s+[A-Za-z0-9._~+/=-]+/gi, '$1 [REDACTED]')

  // Replace sensitive host directory prefixes (longest first so nested roots match cleanly).
  const normalizedRoots = sensitiveRoots
    .filter((entry): entry is { path: string; label: string } =>
      Boolean(entry.path && entry.path.trim().length > 0),
    )
    .map(entry => ({
      path: entry.path.replace(/[\\/]+$/, ''),
      label: entry.label,
    }))
    .filter(entry => entry.path.length > 0)
    .sort((a, b) => b.path.length - a.path.length)

  for (const root of normalizedRoots) {
    const isWindowsStyle = /^[a-zA-Z]:/.test(root.path) || root.path.includes('\\')
    const segments = root.path.split(/[\\/]+/).map(escapeRegExp)
    const pattern = new RegExp(
      segments.join('[\\\\/]+'),
      process.platform === 'win32' || isWindowsStyle ? 'gi' : 'g',
    )
    result = result.replace(pattern, root.label)
  }

  return result
}

/**
 * Returns a portable forward-slash path relative to `baseDir` when `targetPath`
 * resides inside `baseDir`; otherwise returns `fallbackLabel` to avoid leaking
 * machine-specific OS absolute paths.
 */
export function toSafeDisplayPath(
  targetPath: string,
  baseDir: string,
  fallbackLabel = '(configured)',
): string {
  if (!targetPath || targetPath.trim().length === 0) return ''
  const rel = relative(resolve(baseDir), resolve(targetPath))
  if (rel === '') return '.'
  if (
    !isAbsolute(rel) &&
    rel !== '..' &&
    !rel.startsWith('..\\') &&
    !rel.startsWith('../') &&
    !/^[a-zA-Z]:/.test(rel)
  ) {
    return rel.replaceAll('\\', '/')
  }
  return fallbackLabel
}
