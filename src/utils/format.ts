export function formatCount(count: number): string {
  return count.toLocaleString('en-US')
}

export function formatDuration(elapsedMs: number): string {
  return elapsedMs < 1000
    ? `${Math.round(elapsedMs)}ms`
    : `${(elapsedMs / 1000).toFixed(2)}s`
}

export interface TruncationResult {
  text: string
  truncated: boolean
  shown: number
  total: number
}

export function truncateLines(
  text: string,
  maxLines: number,
  tip?: string,
): TruncationResult {
  const lines = text.split(/\r?\n/)
  if (lines.length <= maxLines) {
    return { text, truncated: false, shown: lines.length, total: lines.length }
  }

  const kept = lines.slice(0, maxLines)
  kept.push(`\n[TRUNCATED] Showing ${maxLines}/${lines.length} lines.`)
  if (tip) {
    kept.push(`(Tip: ${tip})`)
  }

  return {
    text: kept.join('\n'),
    truncated: true,
    shown: maxLines,
    total: lines.length,
  }
}

export function truncateBytes(
  text: string,
  maxBytes: number,
  tip?: string,
): TruncationResult {
  const encoder = new TextEncoder()
  const bytes = encoder.encode(text)
  if (bytes.byteLength <= maxBytes) {
    return {
      text,
      truncated: false,
      shown: bytes.byteLength,
      total: bytes.byteLength,
    }
  }

  const decoder = new TextDecoder()
  let sliced = decoder.decode(bytes.subarray(0, maxBytes))
  // Drop trailing replacement character if we cut mid-codepoint.
  if (sliced.endsWith('\uFFFD')) {
    sliced = sliced.slice(0, -1)
  }

  let output = `${sliced}\n\n[TRUNCATED] Output exceeded ${formatCount(maxBytes)} bytes.`
  if (tip) {
    output += `\n(Tip: ${tip})`
  }

  return {
    text: output,
    truncated: true,
    shown: maxBytes,
    total: bytes.byteLength,
  }
}
