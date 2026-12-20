export type FtsQueryMode = 'and' | 'or' | 'phrase'

const FTS_RESERVED_KEYWORDS = new Set(['AND', 'OR', 'NOT', 'NEAR'])

/**
 * Quote a literal token for safe use in SQLite FTS5 MATCH queries.
 */
function quoteFtsToken(token: string): string {
  return `"${token.replaceAll('"', '""')}"`
}

/**
 * Builds a safe SQLite FTS5 MATCH expression from arbitrary user input.
 * Handles punctuation-heavy identifiers like `item.use`, `Components.Reactor`,
 * `Barotrauma.Item`, and reserved FTS keywords (`AND`, `OR`, `NOT`, `NEAR`).
 */
export function buildFtsQuery(input: string, mode: FtsQueryMode = 'and'): string | null {
  const trimmed = input.trim()
  if (trimmed.length === 0) return null

  if (mode === 'phrase') {
    return quoteFtsToken(trimmed)
  }

  // Extract either explicitly double-quoted phrases or whitespace-delimited terms.
  const rawTerms = trimmed.match(/"[^"]+"|\S+/g) ?? []
  const clauses: string[] = []

  for (const raw of rawTerms) {
    if (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) {
      const inner = raw.slice(1, -1).trim()
      if (inner.length > 0) {
        clauses.push(quoteFtsToken(inner))
      }
      continue
    }

    // If the term contains punctuation (e.g. `item.use`, `Components.Reactor`, `Barotrauma.Item`),
    // quoting keeps unicode61 tokenization intact as a phrase match instead of triggering FTS operators.
    const isSimpleWord = /^[A-Za-z0-9_]+$/.test(raw)
    if (isSimpleWord) {
      if (FTS_RESERVED_KEYWORDS.has(raw.toUpperCase())) {
        clauses.push(quoteFtsToken(raw))
      } else if (raw.length >= 2) {
        clauses.push(`${quoteFtsToken(raw)}*`)
      } else {
        clauses.push(quoteFtsToken(raw))
      }
      continue
    }

    // Strip leading/trailing wildcard/operator noise if there are no alphanumeric chars left.
    const cleaned = raw.replace(/^[^A-Za-z0-9_]+|[^A-Za-z0-9_]+$/g, '')
    if (cleaned.length === 0) continue

    if (/^[A-Za-z0-9_]+$/.test(cleaned)) {
      clauses.push(
        cleaned.length >= 2 && !FTS_RESERVED_KEYWORDS.has(cleaned.toUpperCase())
          ? `${quoteFtsToken(cleaned)}*`
          : quoteFtsToken(cleaned),
      )
    } else {
      clauses.push(quoteFtsToken(cleaned))
    }
  }

  if (clauses.length === 0) return null
  return clauses.join(mode === 'or' ? ' OR ' : ' ')
}

/**
 * Escapes `%`, `_`, and `\` for safe SQL LIKE fallback queries using `ESCAPE '\'`.
 */
export function escapeLikePattern(input: string): string {
  return input
    .replaceAll('\\', '\\\\')
    .replaceAll('%', '\\%')
    .replaceAll('_', '\\_')
}
